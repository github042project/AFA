"""LLM provider abstraction for the agent's reasoning.

Two providers:

- ``anthropic`` — real reasoning via the Anthropic API (key from env).
- ``none``      — a deterministic, offline planner used when no key is set, so
  the loop, the demo and the tests all run with zero network access.

The provider only ever returns short text/JSON; it never has network access to
anything but the Anthropic API, and the replica calls are made by the modules
through the scope-guarded client, never by the LLM.
"""

from __future__ import annotations

from typing import Protocol


class LLMProvider(Protocol):
    name: str

    async def complete(self, system: str, prompt: str) -> str: ...


class NullProvider:
    """Offline provider. Returns an empty string; callers fall back to templates."""

    name = "none"

    async def complete(self, system: str, prompt: str) -> str:  # noqa: ARG002
        return ""


class AnthropicProvider:
    name = "anthropic"

    def __init__(self, api_key: str, model: str) -> None:
        from anthropic import AsyncAnthropic

        self._client = AsyncAnthropic(api_key=api_key)
        self._model = model

    async def complete(self, system: str, prompt: str) -> str:
        msg = await self._client.messages.create(
            model=self._model,
            max_tokens=600,
            system=system,
            messages=[{"role": "user", "content": prompt}],
        )
        parts = [b.text for b in msg.content if getattr(b, "type", None) == "text"]
        return "\n".join(parts).strip()


def make_provider(provider: str, api_key: str, model: str) -> LLMProvider:
    if provider == "anthropic" and api_key:
        return AnthropicProvider(api_key=api_key, model=model)
    return NullProvider()
