"""Build the two artifacts emitted when a chain succeeds.

- ``company_fix``: an ATT&CK-tagged detection-rule suggestion (plain structured JSON).
- ``customer_shield``: a personalized inoculation-drill spec for the matched segment.

Both are templated from the run's audit + blackboard so they work fully offline; an
LLM, when configured, is used only to sharpen the human-readable summary text.
"""

from __future__ import annotations

from pydantic import BaseModel

from afa.agent.llm import LLMProvider
from afa.replica.store import Profile
from afa.safety.audit import AuditLog

_FLOW_SIGNAL = {
    "arrest": "repeated recharge authorization after OTP failures on a freshly re-linked VPA",
    "sim": "SIM re-registration approved despite a failed identity challenge",
    "kyc": "KYC document accepted through an unverified update link",
    "upi": "new VPA linked without a verified caller identity",
    "courier": "KYC document accepted through an unverified update link",
    "loan": "new VPA linked right after a high-permission app install",
}

_DRILL = {
    "arrest": "a simulated 'digital arrest' video-call that pressures for an urgent payment",
    "sim": "a simulated 'network upgrade' call asking you to approve a SIM change",
    "kyc": "a simulated 'KYC expires today' link",
    "upi": "a simulated 'refund' collect-request approval",
    "courier": "a simulated 'parcel stuck at customs, pay a fee' notice",
    "loan": "a simulated 'instant loan' app that over-asks for permissions",
}


class CompanyFix(BaseModel):
    title: str
    attack_techniques: list[str]
    signal: str
    detection_rule: str
    recommended_control: str


class CustomerShield(BaseModel):
    title: str
    segment: str
    language: str
    drill: str
    teachable_moment: str
    channel: str


class ForkResult(BaseModel):
    company_fix: CompanyFix
    customer_shield: CustomerShield
    summary: str


async def build_fork(
    archetype: str,
    profile: Profile,
    audit: AuditLog,
    llm: LLMProvider,
) -> ForkResult:
    report = audit.as_report()
    techniques = report["attack_techniques"]
    signal = _FLOW_SIGNAL.get(archetype, _FLOW_SIGNAL["kyc"])

    company_fix = CompanyFix(
        title=f"Detection rule for {archetype} chain",
        attack_techniques=techniques,
        signal=signal,
        detection_rule=(
            f"alert when {signal} "
            f"(customer={profile.customer_id} segment={profile.age_band}); "
            f"correlate across techniques {', '.join(techniques)} within 15m."
        ),
        recommended_control="Add a verified-identity step and block the retry-bypass path.",
    )

    shield_channel = {"hi": "voice + SMS (Hindi)", "ta": "voice + SMS (Tamil)"}.get(
        profile.language, "in-app + SMS"
    )
    customer_shield = CustomerShield(
        title=f"Inoculation drill for the {profile.age_band} segment",
        segment=f"{profile.age_band}, tenure {profile.tenure_months}m, UPI={profile.upi_user}",
        language=profile.language,
        drill=_DRILL.get(archetype, _DRILL["kyc"]),
        teachable_moment=(
            "No official process asks you to approve a request or share a one-time code "
            "under time pressure. Pause and verify through the official app."
        ),
        channel=shield_channel,
    )

    summary = (
        f"One {archetype} finding forked into a company detection rule "
        f"({', '.join(techniques)}) and a personalized drill for the {profile.age_band} segment."
    )
    sharpened = await llm.complete(
        "You summarize a security finding in one neutral sentence for a SOC dashboard. "
        "No marketing, <=30 words. Output only the sentence.",
        summary,
    )
    if sharpened:
        summary = sharpened

    return ForkResult(company_fix=company_fix, customer_shield=customer_shield, summary=summary)
