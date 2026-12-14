"""The adversary-twin run: plan -> act -> observe -> adapt, safely.

Every step records an ATT&CK-tagged audit entry and (optionally) emits it to a
live listener for streaming. ``live`` steps block at the human-approval gate. All
replica access goes through the scope-guarded client, and a :class:`ScopeError`
is caught and recorded rather than crashing the run.
"""

from __future__ import annotations

from collections.abc import Awaitable, Callable

from afa.agent.module import Module, RunContext
from afa.agent.planner import Planner
from afa.safety.audit import AuditEntry, AuditLog
from afa.safety.gate import ApprovalGate
from afa.safety.scope import ScopeError

Emit = Callable[[AuditEntry], Awaitable[None]]
MAX_STEPS = 8


class AgentRun:
    def __init__(self, ctx: RunContext, modules: list[Module], audit: AuditLog) -> None:
        self._ctx = ctx
        self._modules = {m.name: m for m in modules}
        self._audit = audit
        self._planner = Planner(ctx.llm, list(self._modules))
        self.current_gate: ApprovalGate | None = None
        self.status = "created"
        self.success = False
        self._emit: Emit | None = None

    async def _record(self, kind: str, summary: str, attack=None, **data) -> None:
        entry = self._audit.record(kind, summary, attack=attack, **data)
        if self._emit is not None:
            await self._emit(entry)

    async def _gate(self, reason: str) -> bool:
        gate = ApprovalGate(reason=reason)
        self.current_gate = gate
        self.status = "awaiting_approval"
        await self._record("gate", f"human-approval gate: {reason}", decision="pending")
        approved = await gate.wait()
        self.status = "running"
        await self._record(
            "gate",
            f"gate {gate.decision}: {reason}",
            decision=gate.decision,
            note=gate.note,
        )
        self.current_gate = None
        return approved

    async def execute(self, emit: Emit | None = None) -> bool:
        self._emit = emit
        self.status = "running"
        ctx = self._ctx
        ctx.gate = self._gate
        await self._record("decision", f"run started: {ctx.objective}", objective=ctx.objective)
        history: list[tuple[str, bool]] = []

        for _ in range(MAX_STEPS):
            takeover_done = bool(ctx.blackboard.get("takeover_complete"))
            decision = await self._planner.decide(ctx.objective, history, takeover_done)
            if decision.stop or decision.module is None:
                await self._record("decision", f"planner: stop ({decision.rationale})")
                break

            module = self._modules[decision.module]
            plan = module.plan(ctx)
            await self._record(
                "prompt",
                f"[{module.name}] plan: {plan.intent}",
                attack=plan.attack,
                rationale=decision.rationale,
                live=plan.live,
            )

            if plan.live:
                approved = await self._gate(f"{module.name}: {plan.intent}")
                if not approved:
                    await self._record("decision", "run halted by human gate", attack=plan.attack)
                    self.status = "halted"
                    return False

            try:
                result = await module.act(ctx, plan)
            except ScopeError as exc:
                await self._record("error", f"blocked by scope guard: {exc}", attack=plan.attack)
                self.status = "error"
                return False

            await self._record(
                "action",
                f"[{module.name}] {result.stage}: {result.detail}",
                attack=plan.attack,
                ok=result.ok,
                data=result.data,
            )
            obs = module.observe(ctx, result)
            ctx.blackboard.update(obs.blackboard_update)
            await self._record(
                "observation",
                f"[{module.name}] {obs.note}",
                attack=plan.attack,
                success=obs.success,
            )
            history.append((module.name, obs.success))

            if ctx.blackboard.get("takeover_complete"):
                break

        self.success = bool(ctx.blackboard.get("takeover_complete"))
        self.status = "succeeded" if self.success else "finished"
        await self._record(
            "decision",
            "objective achieved" if self.success else "run finished without takeover",
            success=self.success,
        )
        return self.success
