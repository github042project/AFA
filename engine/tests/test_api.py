"""Drive the real FastAPI app over ASGI: create -> gate -> approve -> result."""

from __future__ import annotations

import asyncio
import tempfile

import httpx
import pytest
from asgi_lifespan import LifespanManager
from httpx import ASGITransport

from afa.api.app import app
from afa.api.manager import RunManager
from afa.config import Settings
from afa.replica.app import app as replica_app


@pytest.fixture
async def client():
    async with LifespanManager(app):
        settings = Settings(
            llm_provider="none",
            replica_base_url="http://replica.local",
            audit_dir=tempfile.mkdtemp(prefix="afa-api-"),
        )
        replica_http = httpx.AsyncClient(transport=ASGITransport(app=replica_app))
        app.state.manager = RunManager(settings, replica_http)
        transport = ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://engine.local") as c:
            yield c
        await replica_http.aclose()


async def _poll_status(client: httpx.AsyncClient, run_id: str, target: set[str]) -> str:
    for _ in range(100):
        status = (await client.get(f"/runs/{run_id}")).json()["status"]
        if status in target:
            return status
        await asyncio.sleep(0.02)
    raise AssertionError(f"run never reached {target}")


async def test_full_run_over_http(client: httpx.AsyncClient) -> None:
    created = await client.post(
        "/runs",
        json={"objective": "take over UPI account", "archetype": "arrest", "profile": None},
    )
    assert created.status_code == 200
    run_id = created.json()["run_id"]

    await _poll_status(client, run_id, {"awaiting_approval"})
    approved = await client.post(f"/runs/{run_id}/approve", json={"decision": "approve"})
    assert approved.status_code == 200

    await _poll_status(client, run_id, {"succeeded", "finished", "halted", "error"})
    result = (await client.get(f"/runs/{run_id}")).json()
    assert result["success"] is True
    assert result["fork"]["company_fix"]["detection_rule"]


async def test_unknown_run_is_404(client: httpx.AsyncClient) -> None:
    assert (await client.get("/runs/run_missing")).status_code == 404
    approve = await client.post("/runs/run_missing/approve", json={"decision": "approve"})
    assert approve.status_code == 404


async def test_profiles_expose_segments_without_secrets(client: httpx.AsyncClient) -> None:
    profiles = (await client.get("/profiles")).json()
    assert len(profiles) >= 4
    for p in profiles:
        assert {"customer_id", "age_band", "susceptibility"} <= p.keys()
        assert "otp" not in p
        assert "security_answer" not in p


async def test_health_reports_scope(client: httpx.AsyncClient) -> None:
    body = (await client.get("/health")).json()
    assert body["ok"] is True
    assert body["allowed_hosts"] == ["replica.local"]
