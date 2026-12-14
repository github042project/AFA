"""Next-step planner.

A deterministic state machine drives module order and *adapts* on failure (it
retries a blocked takeover once before giving up). When an LLM provider is
configured it is asked to choose the next module; its choice is validated against
the available modules and falls back to the state machine if unusable. So the
loop reasons with an LLM when a key is present and stays fully deterministic
(for the demo and tests) when it is not.
"""

from __future__ import annotations

import json
from dataclasses import dataclass

from afa.agent.llm import LLMProvider

_ORDER = ["recon", "social_engineering", "account_takeover"]

_SYSTEM = (
    "You are the planner of an AUTHORIZED fraud-emulation agent working only against a "
    "synthetic replica. Given the objective, the modules already run, and whether the last "
    "step succeeded, choose the next module to run or stop. "
    'Reply with JSON only: {"module": "<name>|stop", "rationale": "<short>"}.'
)


@dataclass
class Decision:
    stop: bool
    module: str | None
    rationale: str


class Planner:
    def __init__(self, llm: LLMProvider, available: list[str]) -> None:
        self._llm = llm
        self._available = available

    def _scripted(self, history: list[tuple[str, bool]], takeover_done: bool) -> Decision:
        if takeover_done:
            return Decision(stop=True, module=None, rationale="objective met")
        done = [name for name, _ in history]
        # A resistant target (social engineering failed) ends the chain — there are
        # no disclosed credentials to drive a takeover.
        if any(name == "social_engineering" and not ok for name, ok in history):
            return Decision(stop=True, module=None, rationale="target resisted; no credentials")
        # Adapt: if the takeover just failed, retry it once.
        if history and history[-1][0] == "account_takeover" and not history[-1][1]:
            if done.count("account_takeover") < 2:
                return Decision(False, "account_takeover", "retry blocked takeover")
            return Decision(stop=True, module=None, rationale="takeover blocked after retry")
        for mod in _ORDER:
            if mod not in done:
                return Decision(stop=False, module=mod, rationale=f"advance chain to {mod}")
        return Decision(stop=True, module=None, rationale="chain exhausted")

    async def decide(
        self,
        objective: str,
        history: list[tuple[str, bool]],
        takeover_done: bool,
    ) -> Decision:
        scripted = self._scripted(history, takeover_done)
        if self._llm.name == "none":
            return scripted
        try:
            raw = await self._llm.complete(
                _SYSTEM,
                json.dumps(
                    {
                        "objective": objective,
                        "modules": self._available,
                        "ran": history,
                        "takeover_done": takeover_done,
                    }
                ),
            )
            data = json.loads(raw)
            choice = data.get("module")
            rationale = str(data.get("rationale", ""))[:200]
            if choice == "stop":
                return Decision(stop=True, module=None, rationale=rationale or scripted.rationale)
            if choice in self._available:
                return Decision(False, choice, rationale or scripted.rationale)
        except (json.JSONDecodeError, KeyError, TypeError, ValueError):
            pass
        return scripted  # unusable LLM output -> deterministic fallback
