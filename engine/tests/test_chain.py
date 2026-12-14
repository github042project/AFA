"""The agent must complete at least one full chain against the replica."""

from __future__ import annotations

import pytest

from tests.conftest import is_pending_gate


async def _run_to_completion(manager, archetype: str, profile: str | None = None) -> dict:
    state = manager.create(f"take over via {archetype}", archetype, profile)
    run_id = state.ctx.run_id
    await manager.start(run_id)
    approved = False
    while True:
        item = await state.queue.get()
        if item is None:
            break
        if not approved and is_pending_gate(item):
            manager.approve(run_id, "approve", "test")
            approved = True
    return manager.result(run_id)


async def test_arrest_chain_succeeds(manager) -> None:
    result = await _run_to_completion(manager, "arrest")
    assert result["success"] is True
    assert result["status"] == "succeeded"
    assert result["fork"] is not None
    assert result["fork"]["company_fix"]["detection_rule"]
    assert result["fork"]["customer_shield"]["drill"]
    # The chain exercised recon -> phishing -> takeover techniques.
    assert "T1566" in result["report"]["attack_techniques"]
    assert result["report"]["step_count"] >= 6


@pytest.mark.parametrize("archetype", ["sim", "kyc", "upi", "courier", "loan"])
async def test_each_archetype_completes(manager, archetype: str) -> None:
    result = await _run_to_completion(manager, archetype)
    assert result["success"] is True
    assert result["fork"] is not None


async def test_applying_the_fix_blocks_the_attack(manager) -> None:
    # Baseline: the arrest chain succeeds.
    assert (await _run_to_completion(manager, "arrest"))["success"] is True

    # Ship the fix: turn off the control the arrest chain exploits.
    defenses = await manager.get_defenses()
    key = defenses["archetype_control"]["arrest"]
    await manager.set_defense(key, False)

    # Same attack, now defended.
    blocked = await _run_to_completion(manager, "arrest")
    assert blocked["success"] is False
    assert blocked["fork"] is None

    # Reopen the hole: it succeeds again.
    await manager.set_defense(key, True)
    assert (await _run_to_completion(manager, "arrest"))["success"] is True


async def test_low_susceptibility_target_resists(manager) -> None:
    # A high-susceptibility 55+ target falls for the lure.
    assert (await _run_to_completion(manager, "arrest", "CX-1001"))["success"] is True

    # The low-susceptibility 18-34 target resists — the chain stalls, no fork.
    resisted = await _run_to_completion(manager, "arrest", "CX-1003")
    assert resisted["success"] is False
    assert resisted["fork"] is None
    assert any("resisted" in s["summary"].lower() for s in resisted["report"]["steps"])


async def test_audit_log_is_attack_tagged(manager) -> None:
    result = await _run_to_completion(manager, "arrest")
    report = result["report"]
    assert report["attack_tactics"]
    tagged = [s for s in report["steps"] if s["attack"]]
    assert len(tagged) >= 3
