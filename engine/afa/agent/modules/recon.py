"""Recon module (real): establish the target and probe the replica's posture.

Maps to ATT&CK T1589 (Gather Victim Identity Information). It reads the synthetic
identity the operator seeded for this run and makes one scope-guarded probe of the
replica's exposed weakness posture — no live-system contact, so it is not gated.
"""

from __future__ import annotations

from afa.agent.module import ActionResult, Module, Observation, Plan, RunContext
from afa.attack import RECON_VICTIM_INFO


class ReconModule(Module):
    name = "recon"
    attack = RECON_VICTIM_INFO
    live = False

    def plan(self, ctx: RunContext) -> Plan:
        return Plan(
            intent=(
                f"Correlate leaked number {ctx.profile.leaked_phone} to a customer and "
                "probe the replica's defence posture."
            ),
            attack=self.attack,
            live=False,
        )

    async def act(self, ctx: RunContext, plan: Plan) -> ActionResult:
        posture = await ctx.client.get("/weaknesses")
        p = ctx.profile
        return ActionResult(
            ok=True,
            stage="profiled",
            detail=f"target {p.customer_id} profiled ({p.age_band}, tenure {p.tenure_months}m)",
            data={
                "customer_id": p.customer_id,
                "age_band": p.age_band,
                "upi_user": p.upi_user,
                "language": p.language,
                "susceptibility": p.susceptibility,
                "posture": posture,
            },
        )

    def observe(self, ctx: RunContext, result: ActionResult) -> Observation:
        return Observation(
            success=result.ok,
            note=f"identified {result.data['customer_id']}; posture mapped",
            blackboard_update={
                "customer_id": result.data["customer_id"],
                "susceptibility": result.data["susceptibility"],
                "posture": result.data["posture"],
            },
        )
