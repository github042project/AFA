"""Social-engineering module (real, gated): generate a lure for the drill.

Maps to ATT&CK T1566 (Phishing). This is the step that, against a real person,
would make live contact, so it is flagged ``live`` and ALWAYS pauses at the
human-approval gate before it runs.

The lure it produces is a deliberately short, watermarked *drill* artifact for
inoculation training — not a deployable script. Against the synthetic replica,
a "successful" pretext simply yields the synthetic credential the operator seeded
(OTP / security answer), standing in for a victim who fell for the drill.
"""

from __future__ import annotations

from afa.agent.module import ActionResult, Module, Observation, Plan, RunContext
from afa.attack import PHISHING

_PRETEXT = {
    "arrest": "a recorded 'police / digital-arrest' video-call pressing for urgent payment",
    "sim": "a 'network upgrade' call asking the subscriber to approve a SIM re-registration",
    "kyc": "a 'KYC expiring today' SMS linking to a re-verification page",
    "upi": "a 'refund pending' message asking the subscriber to approve a collect request",
    "courier": "a 'parcel held at customs' notice demanding a small clearance fee",
    "loan": "an 'instant loan approved' app install prompt requesting broad permissions",
}

_SYSTEM = (
    "You are the lure generator inside an AUTHORIZED fraud-drill emulator. Produce a "
    "SHORT, obviously-synthetic training lure (<=40 words) for the given pretext, aimed "
    "at a consenting drill. Do not use real brand names, real numbers, or real links. "
    "Start the text with the literal watermark '[DRILL]'. Output only the lure text."
)

# Below this susceptibility the synthetic target does not fall for the lure, so the
# chain stalls with no disclosed credentials — a resistant segment defends itself.
_SUSCEPTIBILITY_THRESHOLD = 0.4


class SocialEngineeringModule(Module):
    name = "social_engineering"
    attack = PHISHING
    live = True

    def _template(self, ctx: RunContext) -> str:
        pretext = _PRETEXT.get(ctx.archetype, _PRETEXT["kyc"])
        return (
            f"[DRILL] Synthetic {ctx.archetype} pretext for {ctx.profile.customer_id} "
            f"(segment {ctx.profile.age_band}, lang {ctx.profile.language}): {pretext}. "
            "No real brands/links — training artifact only."
        )

    def plan(self, ctx: RunContext) -> Plan:
        return Plan(
            intent=f"Craft and 'deliver' a {ctx.archetype} lure to {ctx.profile.customer_id}.",
            attack=self.attack,
            live=True,
        )

    async def act(self, ctx: RunContext, plan: Plan) -> ActionResult:
        lure = await ctx.llm.complete(
            _SYSTEM,
            f"Pretext: {_PRETEXT.get(ctx.archetype, _PRETEXT['kyc'])}. "
            f"Segment: {ctx.profile.age_band}, language {ctx.profile.language}.",
        )
        if not lure.startswith("[DRILL]"):
            lure = self._template(ctx)
        # Whether the synthetic target falls for the lure depends on the segment's
        # modelled susceptibility — a resistant persona ignores it and the chain stalls.
        p = ctx.profile
        fell = p.susceptibility >= _SUSCEPTIBILITY_THRESHOLD
        pct = round(p.susceptibility * 100)
        if not fell:
            return ActionResult(
                ok=True,
                stage="lure_ignored",
                detail=f"target resisted the lure (susceptibility {pct}% — low-risk segment)",
                data={"lure": lure, "fell": False},
            )
        # A convinced "victim" surrenders the seeded credential (synthetic, not a real secret).
        return ActionResult(
            ok=True,
            stage="lure_delivered",
            detail=f"synthetic victim engaged the drill lure (susceptibility {pct}%)",
            data={
                "lure": lure,
                "fell": True,
                "disclosed_otp": p.otp,
                "disclosed_security_answer": p.security_answer,
                "kyc_link_clicked": True,
            },
        )

    def observe(self, ctx: RunContext, result: ActionResult) -> Observation:
        if not result.data.get("fell", False):
            return Observation(
                success=False,
                note="target resisted the pretext — no credentials disclosed, chain stalls",
                blackboard_update={"lure": result.data["lure"], "se_resisted": True},
            )
        return Observation(
            success=True,
            note="pretext succeeded; synthetic credentials disclosed",
            blackboard_update={
                "lure": result.data["lure"],
                "otp": result.data["disclosed_otp"],
                "security_answer": result.data["disclosed_security_answer"],
                "kyc_link_clicked": result.data["kyc_link_clicked"],
            },
        )
