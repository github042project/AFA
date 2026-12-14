"""End-to-end terminal proof: run one full kill-chain against the mock replica.

No servers and no network: the agent talks to the in-process replica via an ASGI
transport. Prints each ATT&CK-tagged step, auto-approves the human gate, and shows
the dual-fork result. Run from engine/:  python scripts/demo_run.py
"""

from __future__ import annotations

import asyncio
import sys
import tempfile
from pathlib import Path

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from afa.api.manager import RunManager  # noqa: E402
from afa.config import Settings  # noqa: E402
from afa.replica.app import app as replica_app  # noqa: E402

C = {
    "r": "\033[91m", "c": "\033[96m", "g": "\033[92m",
    "y": "\033[93m", "d": "\033[90m", "x": "\033[0m",
}


def _pending_gate(item: dict) -> bool:
    return item.get("kind") == "gate" and item.get("data", {}).get("decision") == "pending"


def line(item: dict) -> None:
    kind = item.get("kind", "?")
    if kind == "fork_result":
        f = item["fork"]
        print(f"\n{C['g']}┌─ DUAL-FORK OUTPUT ─────────────────────────────{C['x']}")
        print(f"{C['g']}│ {f['summary']}{C['x']}")
        cf = f["company_fix"]
        print(f"{C['c']}│ COMPANY FIX:{C['x']} {cf['title']}")
        print(f"{C['d']}│   rule: {cf['detection_rule']}{C['x']}")
        cs = f["customer_shield"]
        print(f"{C['g']}│ CUSTOMER SHIELD:{C['x']} {cs['title']}")
        print(f"{C['d']}│   drill: {cs['drill']}  ({cs['channel']}){C['x']}")
        print(f"{C['g']}└────────────────────────────────────────────────{C['x']}")
        return
    if kind == "complete":
        tag = C["g"] + "SUCCESS" if item["success"] else C["y"] + "ENDED"
        print(f"\n{tag}{C['x']} — status={item['status']}")
        return
    attack = item.get("attack")
    tag = f"{C['r']}[{attack['technique_id']}]{C['x']} " if attack else ""
    colors = {"gate": C["y"], "action": C["c"], "observation": C["g"], "error": C["r"]}
    col = colors.get(kind, C["d"])
    print(f"{col}{kind:12}{C['x']} {tag}{item.get('summary', '')}")


async def main() -> None:
    settings = Settings(
        llm_provider="none",
        replica_base_url="http://replica.local",
        audit_dir=tempfile.mkdtemp(prefix="afa-audit-"),
    )
    transport = httpx.ASGITransport(app=replica_app)
    async with httpx.AsyncClient(transport=transport) as http:
        mgr = RunManager(settings, http)
        print(f"{C['d']}scope allow-list: {mgr.scope.allowed}{C['x']}\n")
        state = mgr.create(
            objective="take over a UPI-linked account from a leaked number",
            archetype="arrest",
            profile_id=None,
        )
        run_id = state.ctx.run_id
        prof = state.request["profile"]
        print(f"{C['c']}run {run_id} — archetype=arrest profile={prof}{C['x']}\n")
        await mgr.start(run_id)

        approved = False
        while True:
            item = await state.queue.get()
            if item is None:
                break
            line(item)
            if not approved and _pending_gate(item):
                await asyncio.sleep(0.3)
                print(f"{C['y']}   -> human approves the gate{C['x']}")
                mgr.approve(run_id, "approve", "demo auto-approve")
                approved = True

        report = mgr.result(run_id)["report"]
        print(
            f"\n{C['d']}audit: {report['step_count']} steps · "
            f"techniques {report['attack_techniques']}{C['x']}"
        )


if __name__ == "__main__":
    asyncio.run(main())
