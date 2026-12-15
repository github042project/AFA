"""Persisted records. One row per terminal run, its steps, and any finding.

A ``Run`` is the durable twin of an in-memory run once it reaches a terminal
state; ``Step`` mirrors the append-only audit entries; ``Finding`` is opened when
a chain succeeds (a real weakness was exploited) and carries its own lifecycle.
Everything is scoped by ``workspace_id`` so tenant isolation can land later
without a migration.
"""

from __future__ import annotations

import time

from sqlalchemy import JSON, Column
from sqlmodel import Field, SQLModel


class Workspace(SQLModel, table=True):
    id: str = Field(primary_key=True)
    name: str
    created_at: float = Field(default_factory=time.time)


class Run(SQLModel, table=True):
    id: str = Field(primary_key=True)
    workspace_id: str = Field(default="demo", index=True)
    objective: str
    archetype: str = Field(index=True)
    profile_id: str
    status: str = Field(index=True)
    # Derived label: takeover | resisted | blocked | halted | error
    outcome: str = Field(index=True)
    success: bool = Field(default=False, index=True)
    resisted: bool = False
    step_count: int = 0
    techniques: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    tactics: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    created_at: float = Field(default_factory=time.time, index=True)
    completed_at: float | None = None
    duration_ms: int | None = None


class Step(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    run_id: str = Field(index=True)
    seq: int
    kind: str
    summary: str
    attack_label: str | None = None
    technique_id: str | None = None
    tactic: str | None = None
    ts: float = 0.0
    data: dict = Field(default_factory=dict, sa_column=Column(JSON))


class Finding(SQLModel, table=True):
    id: str = Field(primary_key=True)
    workspace_id: str = Field(default="demo", index=True)
    run_id: str = Field(index=True)
    archetype: str
    weakness_key: str = Field(index=True)
    title: str
    severity: str = Field(index=True)  # critical | high | medium
    # Lifecycle: discovered -> triaged -> fix_proposed -> fix_applied -> retested -> closed
    status: str = Field(default="discovered", index=True)
    technique_ids: list[str] = Field(default_factory=list, sa_column=Column(JSON))
    recommended_fix: str = ""
    created_at: float = Field(default_factory=time.time, index=True)
    last_tested_at: float | None = None
