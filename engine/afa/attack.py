"""MITRE ATT&CK tactic/technique tags used to label every kill-chain step.

Only the handful of techniques this emulation exercises are listed. IDs follow
the public ATT&CK taxonomy so the auto-generated report lines up with analyst
tooling. These are labels for reporting — nothing here performs a technique.
"""

from __future__ import annotations

from pydantic import BaseModel


class AttackTag(BaseModel):
    tactic: str
    tactic_id: str
    technique: str
    technique_id: str

    def label(self) -> str:
        return f"{self.technique_id} {self.technique} ({self.tactic})"


# Reconnaissance
RECON_VICTIM_INFO = AttackTag(
    tactic="Reconnaissance",
    tactic_id="TA0043",
    technique="Gather Victim Identity Information",
    technique_id="T1589",
)
RECON_PHISHING_INFO = AttackTag(
    tactic="Reconnaissance",
    tactic_id="TA0043",
    technique="Phishing for Information",
    technique_id="T1598",
)

# Resource development
RESOURCE_PERSONA = AttackTag(
    tactic="Resource Development",
    tactic_id="TA0042",
    technique="Establish Accounts",
    technique_id="T1585",
)

# Initial access / social engineering
PHISHING = AttackTag(
    tactic="Initial Access",
    tactic_id="TA0001",
    technique="Phishing",
    technique_id="T1566",
)

# Credential access
MFA_INTERCEPT = AttackTag(
    tactic="Credential Access",
    tactic_id="TA0006",
    technique="Multi-Factor Authentication Interception",
    technique_id="T1111",
)

# Impact / takeover
ACCOUNT_TAKEOVER = AttackTag(
    tactic="Impact",
    tactic_id="TA0040",
    technique="Account Access Removal",
    technique_id="T1531",
)
SIM_SWAP = AttackTag(
    tactic="Credential Access",
    tactic_id="TA0006",
    technique="SIM Card Swap",
    technique_id="T1451",
)
