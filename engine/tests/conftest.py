"""Shared fixtures: an in-process replica client, a RunManager, and an isolated DB."""

from __future__ import annotations

import os
import tempfile

# Point the DB at an isolated SQLite file BEFORE any afa.db import builds the engine.
os.environ.setdefault(
    "DATABASE_URL", f"sqlite:///{tempfile.mkdtemp(prefix='afa-db-')}/test.db"
)

import httpx  # noqa: E402
import pytest  # noqa: E402
from sqlalchemy import delete  # noqa: E402
from sqlmodel import Session  # noqa: E402

from afa.api.manager import RunManager  # noqa: E402
from afa.config import Settings  # noqa: E402
from afa.db import models  # noqa: E402
from afa.db.session import engine, init_db  # noqa: E402
from afa.replica.app import app as replica_app  # noqa: E402
from afa.replica.store import Weaknesses, store  # noqa: E402


def is_pending_gate(item: dict) -> bool:
    return item.get("kind") == "gate" and item.get("data", {}).get("decision") == "pending"


@pytest.fixture(scope="session", autouse=True)
def _init_db() -> None:
    init_db()


@pytest.fixture(autouse=True)
def _reset_db() -> None:
    """Terminal records are durable; clear them between tests for isolation."""
    with Session(engine) as s:
        for model in (models.Step, models.Finding, models.Run):
            s.execute(delete(model))
        s.commit()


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
