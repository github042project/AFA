"""In-memory synthetic data + toggleable weakness flags for the replica."""

from __future__ import annotations

import json
from pathlib import Path
from threading import Lock

from pydantic import BaseModel

_FIXTURES = Path(__file__).parent / "fixtures" / "profiles.json"


class Profile(BaseModel):
    customer_id: str
    display_name: str
    age_band: str
    tenure_months: int
    upi_user: bool
    language: str
    leaked_phone: str
    otp: str
    security_question: str
    security_answer: str
    susceptibility: float


class Weaknesses(BaseModel):
    """Each flag enables a specific weakness in the matching flow.

    Defaults mirror a plausibly-vulnerable production config so a drill finds
    something; flip any to ``False`` to simulate the hardening fix.
    """

    kyc_accepts_unverified_link: bool = True
    recharge_otp_bypass_on_retry: bool = True
    upi_link_trusts_caller_id: bool = True
    sim_swap_weak_identity_check: bool = True


class ReplicaStore:
    def __init__(self) -> None:
        self._lock = Lock()
        raw = json.loads(_FIXTURES.read_text(encoding="utf-8"))
        self.profiles: dict[str, Profile] = {}
        self.by_phone: dict[str, Profile] = {}
        for item in raw:
            p = Profile(**item)
            self.profiles[p.customer_id] = p
            self.by_phone[p.leaked_phone] = p
        self.weaknesses = Weaknesses()
        # OTP "sessions" issued during a flow, keyed by customer id.
        self._otp_attempts: dict[str, int] = {}

    def get_by_phone(self, phone: str) -> Profile | None:
        return self.by_phone.get(phone)

    def get(self, customer_id: str) -> Profile | None:
        return self.profiles.get(customer_id)

    def bump_otp_attempt(self, customer_id: str) -> int:
        with self._lock:
            n = self._otp_attempts.get(customer_id, 0) + 1
            self._otp_attempts[customer_id] = n
            return n


store = ReplicaStore()
