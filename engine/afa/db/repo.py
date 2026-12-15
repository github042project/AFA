"""Reads and writes over the persisted records.

All aggregation is done in Python over the fetched rows: at demo scale it is
trivial and stays identical on SQLite and Postgres (no dialect-specific date or
grouping SQL). Swap to pushed-down queries here if volume ever demands it.
"""

from __future__ import annotations

from collections import Counter
from datetime import UTC, datetime

from sqlmodel import Session, select

from afa.db.models import Finding, Run, Step
from afa.db.session import get_session
from afa.safety.audit import AuditEntry

# Synthetic severity per archetype — a demo heuristic, NOT a real-world rating.
_SEVERITY = {
    "sim": "critical",
    "arrest": "high",
    "kyc": "high",
    "upi": "high",
    "courier": "medium",
    "loan": "medium",
}

_WEAKNESS_TITLE = {
    "recharge_otp_bypass_on_retry": "OTP check bypassed on recharge retry",
    "sim_swap_weak_identity_check": "Weak identity challenge on SIM swap",
    "kyc_accepts_unverified_link": "KYC accepts an unverified update link",
    "upi_link_trusts_caller_id": "UPI link trusts a spoofable caller ID",
}


def _outcome(status: str, success: bool, resisted: bool) -> str:
    if success:
        return "takeover"
    if resisted:
        return "resisted"
    if status in ("halted", "error"):
        return status
    return "blocked"


def save_run(
    *,
    run_id: str,
    workspace_id: str,
    objective: str,
    archetype: str,
    profile_id: str,
    status: str,
    success: bool,
    resisted: bool,
    created_at: float,
    completed_at: float | None,
    entries: list[AuditEntry],
    techniques: list[str],
    tactics: list[str],
    weakness_key: str | None,
    recommended_fix: str,
) -> None:
    """Persist one terminal run, its steps, and (on success) a finding. Idempotent."""
    outcome = _outcome(status, success, resisted)
    duration_ms = (
        int((completed_at - created_at) * 1000) if completed_at and created_at else None
    )
    with get_session() as s:
        if s.get(Run, run_id) is not None:
            return  # already saved — never double-count
        s.add(
            Run(
                id=run_id,
                workspace_id=workspace_id,
                objective=objective,
                archetype=archetype,
                profile_id=profile_id,
                status=status,
                outcome=outcome,
                success=success,
                resisted=resisted,
                step_count=len(entries),
                techniques=techniques,
                tactics=tactics,
                created_at=created_at,
                completed_at=completed_at,
                duration_ms=duration_ms,
            )
        )
        for e in entries:
            s.add(
                Step(
                    run_id=run_id,
                    seq=e.seq,
                    kind=e.kind,
                    summary=e.summary,
                    attack_label=e.attack.label() if e.attack else None,
                    technique_id=e.attack.technique_id if e.attack else None,
                    tactic=e.attack.tactic if e.attack else None,
                    ts=e.ts,
                    data=e.data,
                )
            )
        if success and weakness_key:
            s.add(
                Finding(
                    id=f"fnd_{run_id.removeprefix('run_')}",
                    workspace_id=workspace_id,
                    run_id=run_id,
                    archetype=archetype,
                    weakness_key=weakness_key,
                    title=_WEAKNESS_TITLE.get(weakness_key, weakness_key),
                    severity=_SEVERITY.get(archetype, "medium"),
                    technique_ids=techniques,
                    recommended_fix=recommended_fix,
                    created_at=completed_at or created_at,
                )
            )
        s.commit()


def list_runs(
    s: Session,
    *,
    limit: int = 20,
    offset: int = 0,
    archetype: str | None = None,
    status: str | None = None,
    outcome: str | None = None,
    q: str | None = None,
    created_after: float | None = None,
    created_before: float | None = None,
) -> tuple[list[dict], int]:
    ql = q.lower().strip() if q else None

    def keep(r: Run) -> bool:
        if archetype and r.archetype != archetype:
            return False
        if status and r.status != status:
            return False
        if outcome and r.outcome != outcome:
            return False
        if created_after is not None and r.created_at < created_after:
            return False
        if created_before is not None and r.created_at > created_before:
            return False
        haystack = f"{r.id} {r.objective} {r.profile_id} {r.archetype} {r.outcome}".lower()
        return not (ql and ql not in haystack)

    rows = [r for r in s.exec(select(Run)).all() if keep(r)]
    rows.sort(key=lambda r: r.created_at, reverse=True)
    total = len(rows)
    page = rows[offset : offset + limit]
    return [r.model_dump() for r in page], total


def get_run(s: Session, run_id: str) -> dict | None:
    r = s.get(Run, run_id)
    return r.model_dump() if r else None


def list_findings(
    s: Session, *, status: str | None = None, severity: str | None = None
) -> list[dict]:
    rows = s.exec(select(Finding)).all()
    if status:
        rows = [f for f in rows if f.status == status]
    if severity:
        rows = [f for f in rows if f.severity == severity]
    rows.sort(key=lambda f: f.created_at, reverse=True)
    return [f.model_dump() for f in rows]


def run_steps(s: Session, run_id: str) -> list[dict]:
    rows = s.exec(select(Step).where(Step.run_id == run_id)).all()
    rows.sort(key=lambda st: st.seq)
    return [st.model_dump() for st in rows]


def dashboard_metrics(s: Session) -> dict:
    """Everything the SOC Command Center needs, computed from real run records."""
    runs = s.exec(select(Run)).all()
    findings = s.exec(select(Finding)).all()

    total = len(runs)
    by_outcome = Counter(r.outcome for r in runs)
    takeovers = by_outcome.get("takeover", 0)
    blocked = by_outcome.get("blocked", 0)
    resisted = by_outcome.get("resisted", 0)
    denom = takeovers + blocked
    defense_effectiveness = round(100 * blocked / denom, 1) if denom else None

    open_findings = [f for f in findings if f.status != "closed"]
    open_weaknesses = {f.weakness_key for f in open_findings}
    critical = sum(1 for f in open_findings if f.severity == "critical")
    high = sum(1 for f in open_findings if f.severity == "high")

    archetype_distribution = [
        {"archetype": a, "count": c} for a, c in Counter(r.archetype for r in runs).most_common()
    ]
    most_exploited = [
        {
            "weakness_key": k,
            "title": _WEAKNESS_TITLE.get(k, k),
            "count": c,
        }
        for k, c in Counter(f.weakness_key for f in findings).most_common(5)
    ]

    # Highest-failure archetypes: share of runs that ended in a takeover.
    per_arch: dict[str, list[Run]] = {}
    for r in runs:
        per_arch.setdefault(r.archetype, []).append(r)
    archetype_failure_rates = sorted(
        (
            {
                "archetype": a,
                "runs": len(rs),
                "takeovers": sum(1 for r in rs if r.outcome == "takeover"),
                "failure_rate": round(
                    100 * sum(1 for r in rs if r.outcome == "takeover") / len(rs), 1
                ),
            }
            for a, rs in per_arch.items()
        ),
        key=lambda d: d["failure_rate"],
        reverse=True,
    )

    # 14-day trend, bucketed by UTC day in Python (DB-agnostic).
    trend = _trend(runs, days=14)

    recent = sorted(runs, key=lambda r: r.created_at, reverse=True)[:8]
    recent_runs = [
        {
            "id": r.id,
            "archetype": r.archetype,
            "profile_id": r.profile_id,
            "outcome": r.outcome,
            "status": r.status,
            "success": r.success,
            "step_count": r.step_count,
            "created_at": r.created_at,
            "duration_ms": r.duration_ms,
        }
        for r in recent
    ]

    return {
        "totals": {
            "simulations": total,
            "successful_attacks": takeovers,
            "blocked_attacks": blocked,
            "resisted": resisted,
            "open_vulnerabilities": len(open_weaknesses),
            "open_findings": len(open_findings),
            "critical_findings": critical,
            "high_findings": high,
            "defense_effectiveness": defense_effectiveness,
        },
        "archetype_distribution": archetype_distribution,
        "most_exploited_weaknesses": most_exploited,
        "archetype_failure_rates": archetype_failure_rates,
        "trend": trend,
        "recent_runs": recent_runs,
        "has_data": total > 0,
    }


def _trend(runs: list[Run], *, days: int) -> list[dict]:
    today = datetime.now(UTC).date()
    buckets: dict[str, Counter] = {}
    for r in runs:
        day = datetime.fromtimestamp(r.created_at, tz=UTC).date()
        age = (today - day).days
        if 0 <= age < days:
            buckets.setdefault(day.isoformat(), Counter())[r.outcome] += 1
    out = []
    for i in range(days - 1, -1, -1):
        day = today.fromordinal(today.toordinal() - i)
        key = day.isoformat()
        c = buckets.get(key, Counter())
        out.append(
            {
                "date": key,
                "takeover": c.get("takeover", 0),
                "blocked": c.get("blocked", 0),
                "resisted": c.get("resisted", 0),
                "total": sum(c.values()),
            }
        )
    return out
