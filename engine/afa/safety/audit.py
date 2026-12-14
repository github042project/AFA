"""Append-only, ATT&CK-tagged audit log.

Every decision, prompt, action and observation is recorded. The ordered list of
entries for a run IS the auto-generated red-team report. Entries are held in
memory for streaming and also persisted as JSON Lines for retrieval.
"""

from __future__ import annotations

import json
import time
from pathlib import Path

from pydantic import BaseModel, Field

from afa.attack import AttackTag


class AuditEntry(BaseModel):
    ts: float = Field(default_factory=time.time)
    seq: int
    run_id: str
    kind: str  # decision | prompt | action | observation | gate | fork | error
    summary: str
    attack: AttackTag | None = None
    data: dict = {}


class AuditLog:
    """Per-run append-only log; also mirrors to ``<dir>/<run_id>.jsonl``."""

    def __init__(self, run_id: str, directory: str) -> None:
        self.run_id = run_id
        self.entries: list[AuditEntry] = []
        self._dir = Path(directory)
        self._dir.mkdir(parents=True, exist_ok=True)
        self._path = self._dir / f"{run_id}.jsonl"

    def record(
        self,
        kind: str,
        summary: str,
        attack: AttackTag | None = None,
        **data: object,
    ) -> AuditEntry:
        entry = AuditEntry(
            seq=len(self.entries),
            run_id=self.run_id,
            kind=kind,
            summary=summary,
            attack=attack,
            data=dict(data),
        )
        self.entries.append(entry)
        with self._path.open("a", encoding="utf-8") as fh:
            fh.write(entry.model_dump_json() + "\n")
        return entry

    def as_report(self) -> dict:
        """Render the log as a structured red-team report."""
        steps = [
            {
                "seq": e.seq,
                "kind": e.kind,
                "summary": e.summary,
                "attack": e.attack.label() if e.attack else None,
            }
            for e in self.entries
        ]
        tactics = sorted({e.attack.tactic for e in self.entries if e.attack})
        techniques = sorted({e.attack.technique_id for e in self.entries if e.attack})
        return {
            "run_id": self.run_id,
            "step_count": len(self.entries),
            "attack_tactics": tactics,
            "attack_techniques": techniques,
            "steps": steps,
        }

    @classmethod
    def load(cls, run_id: str, directory: str) -> list[AuditEntry]:
        path = Path(directory) / f"{run_id}.jsonl"
        if not path.exists():
            return []
        out: list[AuditEntry] = []
        for line in path.read_text(encoding="utf-8").splitlines():
            if line.strip():
                out.append(AuditEntry(**json.loads(line)))
        return out
