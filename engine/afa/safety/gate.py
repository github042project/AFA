"""Human-approval gate.

Any step the agent marks ``live`` pauses here until an explicit ``approve`` (or
``reject``) call arrives. The gate is an asyncio primitive so the API can block a
run mid-chain and release it when a human acts.
"""

from __future__ import annotations

import asyncio
from dataclasses import dataclass, field


class GateRejected(RuntimeError):
    """Raised inside a run when a human rejects a gated step."""


@dataclass
class ApprovalGate:
    reason: str
    _event: asyncio.Event = field(default_factory=asyncio.Event)
    _approved: bool | None = None
    note: str | None = None

    async def wait(self) -> bool:
        """Block until a human approves (True) or rejects (False)."""
        await self._event.wait()
        return bool(self._approved)

    def approve(self, note: str | None = None) -> None:
        self._approved = True
        self.note = note
        self._event.set()

    def reject(self, note: str | None = None) -> None:
        self._approved = False
        self.note = note
        self._event.set()

    @property
    def resolved(self) -> bool:
        return self._event.is_set()

    @property
    def decision(self) -> str:
        if not self.resolved:
            return "pending"
        return "approved" if self._approved else "rejected"
