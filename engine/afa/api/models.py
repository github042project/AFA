"""API request/response schemas."""

from __future__ import annotations

from pydantic import BaseModel, Field

from afa.fork.generate import ForkResult


class RunRequest(BaseModel):
    objective: str = Field(..., examples=["take over a UPI-linked account from a leaked number"])
    archetype: str = Field(..., examples=["arrest", "sim", "kyc", "upi", "courier", "loan"])
    profile: str | None = Field(
        default=None, description="synthetic customer_id; auto-picked if omitted"
    )


class RunCreated(BaseModel):
    run_id: str
    status: str
    objective: str
    archetype: str
    profile: str


class ApproveRequest(BaseModel):
    decision: str = Field("approve", description='"approve" or "reject"')
    note: str | None = None


class RunResult(BaseModel):
    run_id: str
    status: str
    success: bool
    objective: str
    archetype: str
    profile: str
    fork: ForkResult | None
    report: dict
