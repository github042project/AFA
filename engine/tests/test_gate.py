"""The human-approval gate must block until a decision arrives."""

from __future__ import annotations

import asyncio

from afa.safety.gate import ApprovalGate
from tests.conftest import is_pending_gate


async def test_gate_blocks_until_approved() -> None:
    gate = ApprovalGate(reason="live step")
    waiter = asyncio.create_task(gate.wait())
    await asyncio.sleep(0.01)
    assert not waiter.done()  # still blocked
    assert gate.decision == "pending"
    gate.approve("ok")
    assert await waiter is True
    assert gate.decision == "approved"


async def test_gate_reject() -> None:
    gate = ApprovalGate(reason="live step")
    waiter = asyncio.create_task(gate.wait())
    await asyncio.sleep(0.01)
    gate.reject("no")
    assert await waiter is False
    assert gate.decision == "rejected"


async def test_run_halts_when_gate_rejected(manager) -> None:
    state = manager.create("objective", "kyc", None)
    run_id = state.ctx.run_id
    await manager.start(run_id)

    # Drain until the gate is pending, reject it, then confirm the run halts.
    rejected = False
    while True:
        item = await state.queue.get()
        if item is None:
            break
        if not rejected and is_pending_gate(item):
            manager.approve(run_id, "reject", "halt")
            rejected = True

    result = manager.result(run_id)
    assert result["success"] is False
    assert result["status"] == "halted"
    assert result["fork"] is None
