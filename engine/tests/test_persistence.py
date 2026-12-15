"""Slice 0: terminal runs persist durably and feed the dashboard aggregation."""

from __future__ import annotations

from afa.db import repo
from afa.db.session import get_session
from tests.conftest import is_pending_gate


async def _run(manager, archetype: str, profile: str | None = None) -> dict:
    state = manager.create(f"take over via {archetype}", archetype, profile)
    rid = state.ctx.run_id
    await manager.start(rid)
    approved = False
    while True:
        item = await state.queue.get()
        if item is None:
            break
        if not approved and is_pending_gate(item):
            manager.approve(rid, "approve", "test")
            approved = True
    return manager.result(rid)


async def test_successful_run_is_persisted_with_finding(manager) -> None:
    result = await _run(manager, "arrest", "CX-1001")
    assert result["success"] is True
    with get_session() as s:
        items, total = repo.list_runs(s)
        assert total == 1
        row = items[0]
        assert row["id"] == result["run_id"]
        assert row["outcome"] == "takeover"
        assert row["archetype"] == "arrest"
        assert row["step_count"] >= 6

        findings = repo.list_findings(s)
        assert len(findings) == 1
        assert findings[0]["weakness_key"] == "recharge_otp_bypass_on_retry"
        assert findings[0]["status"] == "discovered"
        assert findings[0]["severity"] == "high"

        steps = repo.run_steps(s, result["run_id"])
        assert len(steps) == row["step_count"]
        assert any(st["technique_id"] == "T1566" for st in steps)


async def test_resisted_run_persists_without_finding(manager) -> None:
    result = await _run(manager, "arrest", "CX-1003")
    assert result["success"] is False
    with get_session() as s:
        items, _ = repo.list_runs(s)
        assert items[0]["outcome"] == "resisted"
        assert repo.list_findings(s) == []


async def test_blocked_run_counts_as_defended(manager) -> None:
    defenses = await manager.get_defenses()
    key = defenses["archetype_control"]["arrest"]
    await manager.set_defense(key, False)  # ship the fix

    result = await _run(manager, "arrest", "CX-1001")
    assert result["success"] is False
    with get_session() as s:
        items, _ = repo.list_runs(s)
        assert items[0]["outcome"] == "blocked"
        assert repo.list_findings(s) == []


async def test_dashboard_metrics_aggregate_outcomes(manager) -> None:
    await _run(manager, "arrest", "CX-1001")  # takeover
    await _run(manager, "arrest", "CX-1003")  # resisted
    with get_session() as s:
        m = repo.dashboard_metrics(s)
    assert m["has_data"] is True
    assert m["totals"]["simulations"] == 2
    assert m["totals"]["successful_attacks"] == 1
    assert m["totals"]["resisted"] == 1
    assert m["totals"]["open_vulnerabilities"] == 1
    assert len(m["trend"]) == 14
    assert m["trend"][-1]["total"] >= 2  # today's bucket holds both
    assert any(d["archetype"] == "arrest" for d in m["archetype_distribution"])


async def test_run_record_and_search_filters(manager) -> None:
    r1 = await _run(manager, "arrest", "CX-1001")
    await _run(manager, "sim", "CX-1002")
    with get_session() as s:
        rec = repo.get_run(s, r1["run_id"])
        assert rec is not None
        assert rec["archetype"] == "arrest"
        assert len(repo.run_steps(s, r1["run_id"])) >= 6

        # free-text search matches the archetype of the sim run only
        items, total = repo.list_runs(s, q="sim")
        assert total == 1
        assert items[0]["archetype"] == "sim"

        # outcome filter catches both takeovers
        _, total_takeover = repo.list_runs(s, outcome="takeover")
        assert total_takeover == 2


async def test_empty_dashboard_reports_no_data(manager) -> None:
    with get_session() as s:
        m = repo.dashboard_metrics(s)
    assert m["has_data"] is False
    assert m["totals"]["simulations"] == 0
    assert m["totals"]["defense_effectiveness"] is None
