"""Shared fixtures: an in-process replica client and a RunManager."""

from __future__ import annotations

import tempfile

import httpx
import pytest

from afa.api.manager import RunManager
from afa.config import Settings
from afa.replica.app import app as replica_app
from afa.replica.store import Weaknesses, store


def is_pending_gate(item: dict) -> bool:
    return item.get("kind") == "gate" and item.get("data", {}).get("decision") == "pending"


@pytest.fixture(autouse=True)
def _reset_replica() -> None:
    """The replica store is process-global; reset it between tests."""
    store.weaknesses = Weaknesses()
    store._otp_attempts.clear()


@pytest.fixture
def settings() -> Settings:
    return Settings(
        llm_provider="none",
        replica_base_url="http://replica.local",
        audit_dir=tempfile.mkdtemp(prefix="afa-test-"),
    )


@pytest.fixture
async def manager(settings: Settings):
    transport = httpx.ASGITransport(app=replica_app)
    async with httpx.AsyncClient(transport=transport) as http:
        yield RunManager(settings, http)
