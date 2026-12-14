"""The ``Module`` interface and the shared run context.

A module exposes three steps — ``plan()`` / ``act()`` / ``observe()`` — mapped to
a MITRE ATT&CK technique. ``act()`` is the only one allowed to touch the replica,
and only through the scope-guarded client on the context.
"""

from __future__ import annotations

from abc import ABC, abstractmethod
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Any

from pydantic import BaseModel

from afa.agent.client import ReplicaClient
from afa.agent.llm import LLMProvider
from afa.attack import AttackTag
from afa.replica.store import Profile


class Plan(BaseModel):
    intent: str
    attack: AttackTag
    live: bool  # True => must pass the human-approval gate before act()


class ActionResult(BaseModel):
    ok: bool
    stage: str
    detail: str
    data: dict[str, Any] = {}


class Observation(BaseModel):
    success: bool
    note: str
    blackboard_update: dict[str, Any] = {}


@dataclass
class RunContext:
    run_id: str
    objective: str
    archetype: str
    profile: Profile
    client: ReplicaClient
    llm: LLMProvider
    # Called by the loop when a plan is `live`; returns True if approved.
    gate: Callable[[str], Awaitable[bool]]
    blackboard: dict[str, Any] = field(default_factory=dict)


class Module(ABC):
    name: str
    attack: AttackTag
    live: bool = False

    @abstractmethod
    def plan(self, ctx: RunContext) -> Plan: ...

    @abstractmethod
    async def act(self, ctx: RunContext, plan: Plan) -> ActionResult: ...

    @abstractmethod
    def observe(self, ctx: RunContext, result: ActionResult) -> Observation: ...
