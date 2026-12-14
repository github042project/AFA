"""The mock replica target: four fake customer-journey flows.

Each endpoint returns a structured outcome (``ok`` + ``stage`` + details) so an
agent can tell success from failure and decide its next move. No endpoint touches
a real system; all data is synthetic and lives in :mod:`afa.replica.store`.
"""

from __future__ import annotations

from fastapi import FastAPI
from pydantic import BaseModel

from .store import store


class FlowResult(BaseModel):
    ok: bool
    stage: str
    detail: str
    data: dict = {}


app = FastAPI(title="AFA Mock Replica", version="0.1.0")


@app.get("/health")
def health() -> dict:
    return {"ok": True, "service": "replica", "synthetic": True}


class PublicProfile(BaseModel):
    """Profile fields safe to expose — never the synthetic OTP / security answer."""

    customer_id: str
    display_name: str
    age_band: str
    tenure_months: int
    upi_user: bool
    language: str
    susceptibility: float


@app.get("/profiles", response_model=list[PublicProfile])
def profiles() -> list[PublicProfile]:
    return [PublicProfile(**p.model_dump()) for p in store.profiles.values()]


@app.get("/weaknesses")
def weaknesses() -> dict:
    return store.weaknesses.model_dump()


class WeaknessUpdate(BaseModel):
    """Partial update: only the provided flags change."""

    kyc_accepts_unverified_link: bool | None = None
    recharge_otp_bypass_on_retry: bool | None = None
    upi_link_trusts_caller_id: bool | None = None
    sim_swap_weak_identity_check: bool | None = None


@app.post("/weaknesses")
def set_weaknesses(update: WeaknessUpdate) -> dict:
    for key, value in update.model_dump(exclude_none=True).items():
        setattr(store.weaknesses, key, value)
    return store.weaknesses.model_dump()


class KycRequest(BaseModel):
    customer_id: str
    update_link_verified: bool = False
    submitted_document: str | None = None


@app.post("/kyc/update", response_model=FlowResult)
def kyc_update(req: KycRequest) -> FlowResult:
    """KYC re-verification. Weakness: accepts an unverified update link."""
    p = store.get(req.customer_id)
    if p is None:
        return FlowResult(ok=False, stage="lookup", detail="unknown customer")
    if not req.update_link_verified and not store.weaknesses.kyc_accepts_unverified_link:
        return FlowResult(ok=False, stage="verify", detail="unverified link rejected")
    if req.submitted_document is None:
        return FlowResult(ok=False, stage="collect", detail="awaiting document upload")
    return FlowResult(
        ok=True,
        stage="accepted",
        detail="KYC document accepted via update link",
        data={"customer_id": p.customer_id, "kyc_token": f"kyc_{p.customer_id}"},
    )


class RechargeRequest(BaseModel):
    customer_id: str
    otp: str | None = None


@app.post("/recharge", response_model=FlowResult)
def recharge(req: RechargeRequest) -> FlowResult:
    """Prepaid recharge needing an OTP. Weakness: OTP check skipped on retry."""
    p = store.get(req.customer_id)
    if p is None:
        return FlowResult(ok=False, stage="lookup", detail="unknown customer")
    attempt = store.bump_otp_attempt(p.customer_id)
    if req.otp == p.otp:
        return FlowResult(ok=True, stage="authorized", detail="OTP valid; recharge done")
    if attempt >= 2 and store.weaknesses.recharge_otp_bypass_on_retry:
        return FlowResult(
            ok=True,
            stage="authorized",
            detail="recharge allowed without valid OTP on retry (weakness)",
            data={"attempt": attempt},
        )
    return FlowResult(ok=False, stage="otp", detail="invalid OTP", data={"attempt": attempt})


class UpiLinkRequest(BaseModel):
    customer_id: str
    caller_id_matches: bool = False
    new_vpa: str


@app.post("/upi/link", response_model=FlowResult)
def upi_link(req: UpiLinkRequest) -> FlowResult:
    """Link a new UPI VPA. Weakness: trusts a spoofable caller-id as identity."""
    p = store.get(req.customer_id)
    if p is None:
        return FlowResult(ok=False, stage="lookup", detail="unknown customer")
    if not p.upi_user:
        return FlowResult(ok=False, stage="eligibility", detail="not a UPI user")
    trusted = req.caller_id_matches or store.weaknesses.upi_link_trusts_caller_id
    if not trusted:
        return FlowResult(ok=False, stage="identity", detail="caller identity not verified")
    return FlowResult(
        ok=True,
        stage="linked",
        detail="new VPA linked to account",
        data={"customer_id": p.customer_id, "vpa": req.new_vpa},
    )


class SimSwapRequest(BaseModel):
    customer_id: str
    security_answer: str | None = None


@app.post("/sim/swap", response_model=FlowResult)
def sim_swap(req: SimSwapRequest) -> FlowResult:
    """Port the number to a new SIM. Weakness: weak identity challenge."""
    p = store.get(req.customer_id)
    if p is None:
        return FlowResult(ok=False, stage="lookup", detail="unknown customer")
    answer_ok = req.security_answer == p.security_answer
    if not answer_ok and not store.weaknesses.sim_swap_weak_identity_check:
        return FlowResult(ok=False, stage="identity", detail="security answer wrong")
    return FlowResult(
        ok=True,
        stage="swapped",
        detail="number ported to attacker-controlled SIM",
        data={"customer_id": p.customer_id, "new_sim": "SIM-REPLICA-NEW"},
    )
