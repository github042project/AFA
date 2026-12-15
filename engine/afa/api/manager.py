"""In-memory run manager: owns runs, streams events, drives the gate + fork."""

from __future__ import annotations

import asyncio
import time
import uuid
from dataclasses import dataclass, field

import httpx

from afa.agent.client import ReplicaClient
from afa.agent.llm import make_provider
from afa.agent.loop import AgentRun
from afa.agent.module import RunContext
from afa.agent.modules import AccountTakeoverModule, ReconModule, SocialEngineeringModule
from afa.config import Settings
from afa.db import repo
from afa.fork.generate import ForkResult, build_fork
from afa.replica.store import Profile, store
from afa.safety.audit import AuditEntry, AuditLog
from afa.safety.scope import ScopeGuard

# Which replica weakness each archetype's chain depends on. Turning this control
# off (shipping the fix) blocks that archetype's takeover.
ARCHETYPE_CONTROL: dict[str, str] = {
    "arrest": "recharge_otp_bypass_on_retry",
    "sim": "sim_swap_weak_identity_check",
    "kyc": "kyc_accepts_unverified_link",
    "upi": "upi_link_trusts_caller_id",
    "courier": "kyc_accepts_unverified_link",
    "loan": "upi_link_trusts_caller_id",
}

# Preferred synthetic target per archetype (all synthetic ids from the fixtures).
_DEFAULT_PROFILE = {
    "arrest": "CX-1001",
    "sim": "CX-1002",
    "kyc": "CX-1004",
    "upi": "CX-1001",
    "courier": "CX-1004",
    "loan": "CX-1002",
}


@dataclass
class RunState:
    run: AgentRun
    audit: AuditLog
    ctx: RunContext
    request: dict
    queue: asyncio.Queue = field(default_factory=asyncio.Queue)
    fork: ForkResult | None = None
    task: asyncio.Task | None = None
    done: asyncio.Event = field(default_factory=asyncio.Event)
    created_at: float = field(default_factory=time.time)


class RunManager:
    def __init__(self, settings: Settings, http: httpx.AsyncClient) -> None:
        self.settings = settings
        self.http = http
        self.scope = ScopeGuard.from_urls([settings.replica_base_url, *settings.extra_hosts])
        self.llm = make_provider(settings.llm_provider, _api_key(), settings.llm_model)
        self.runs: dict[str, RunState] = {}

    def _pick_profile(self, archetype: str, profile_id: str | None) -> Profile:
        if profile_id and (p := store.get(profile_id)):
            return p
        chosen = _DEFAULT_PROFILE.get(archetype, "CX-1001")
        return store.get(chosen) or next(iter(store.profiles.values()))

    def create(self, objective: str, archetype: str, profile_id: str | None) -> RunState:
        run_id = f"run_{uuid.uuid4().hex[:12]}"
        profile = self._pick_profile(archetype, profile_id)
        audit = AuditLog(run_id, self.settings.audit_dir)
        client = ReplicaClient(self.settings.replica_base_url, self.scope, self.http)

        async def _unset_gate(_reason: str) -> bool:  # replaced by the loop before use
            return True

        ctx = RunContext(
            run_id=run_id,
            objective=objective,
            archetype=archetype,
            profile=profile,
            client=client,
            llm=self.llm,
            gate=_unset_gate,
        )
        modules = [ReconModule(), SocialEngineeringModule(), AccountTakeoverModule()]
        run = AgentRun(ctx, modules, audit)
        state = RunState(
            run=run,
            audit=audit,
            ctx=ctx,
            request={
                "objective": objective,
                "archetype": archetype,
                "profile": profile.customer_id,
            },
        )
        self.runs[run_id] = state
        return state

    async def start(self, run_id: str) -> None:
        state = self.runs[run_id]

        async def emit(entry: AuditEntry) -> None:
            await state.queue.put(entry.model_dump(mode="json"))

        async def driver() -> None:
            try:
                success = await state.run.execute(emit=emit)
                if success:
                    state.fork = await build_fork(
                        state.ctx.archetype, state.ctx.profile, state.audit, self.llm
                    )
                    fork_entry = state.audit.record("fork", state.fork.summary)
                    await state.queue.put(fork_entry.model_dump(mode="json"))
                    await state.queue.put(
                        {"kind": "fork_result", "fork": state.fork.model_dump(mode="json")}
                    )
                await state.queue.put(
                    {"kind": "complete", "success": success, "status": state.run.status}
                )
                await self._persist(state, success)
            except Exception as exc:  # noqa: BLE001 — surface, never crash the server
                state.audit.record("error", f"run crashed: {exc}")
                await state.queue.put({"kind": "complete", "success": False, "status": "error"})
                await self._persist(state, False)
            finally:
                state.done.set()
                await state.queue.put(None)  # stream sentinel

        state.task = asyncio.create_task(driver())

    async def _persist(self, state: RunState, success: bool) -> None:
        """Write the terminal run to the DB off the event loop. Never raises."""
        archetype = state.request["archetype"]
        audit = state.audit
        report = audit.as_report()
        resisted = (not success) and any(
            "resisted" in e.summary.lower() for e in audit.entries
        )
        recommended_fix = state.fork.company_fix.recommended_control if state.fork else ""
        try:
            await asyncio.to_thread(
                repo.save_run,
                run_id=state.ctx.run_id,
                workspace_id="demo",
                objective=state.request["objective"],
                archetype=archetype,
                profile_id=state.request["profile"],
                status=state.run.status,
                success=success,
                resisted=resisted,
                created_at=state.created_at,
                completed_at=time.time(),
                entries=list(audit.entries),
                techniques=report["attack_techniques"],
                tactics=report["attack_tactics"],
                weakness_key=ARCHETYPE_CONTROL.get(archetype),
                recommended_fix=recommended_fix,
            )
        except Exception as exc:  # noqa: BLE001 — persistence must never break a run
            audit.record("error", f"persist failed: {exc}")

    def approve(self, run_id: str, decision: str, note: str | None) -> bool:
        state = self.runs.get(run_id)
        if not state or state.run.current_gate is None:
            return False
        if decision == "approve":
            state.run.current_gate.approve(note)
        else:
            state.run.current_gate.reject(note)
        return True

    def _client(self) -> ReplicaClient:
        return ReplicaClient(self.settings.replica_base_url, self.scope, self.http)

    async def list_profiles(self) -> list:
        return await self._client().get("/profiles")

    async def get_defenses(self) -> dict:
        weaknesses = await self._client().get("/weaknesses")
        return {"weaknesses": weaknesses, "archetype_control": ARCHETYPE_CONTROL}

    async def set_defense(self, key: str, enabled: bool) -> dict:
        if key not in set(ARCHETYPE_CONTROL.values()):
            raise ValueError(f"unknown defense '{key}'")
        weaknesses = await self._client().post("/weaknesses", {key: enabled})
        return {"weaknesses": weaknesses, "archetype_control": ARCHETYPE_CONTROL}

    def result(self, run_id: str) -> dict | None:
        state = self.runs.get(run_id)
        if not state:
            return None
        return {
            "run_id": run_id,
            "status": state.run.status,
            "success": state.run.success,
            "objective": state.request["objective"],
            "archetype": state.request["archetype"],
            "profile": state.request["profile"],
            "fork": state.fork.model_dump(mode="json") if state.fork else None,
            "report": state.audit.as_report(),
        }


def _api_key() -> str:
    import os

    return os.environ.get("ANTHROPIC_API_KEY", "")
