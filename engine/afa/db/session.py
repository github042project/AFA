"""Database engine + session, driven by ``DATABASE_URL``.

Defaults to a local SQLite file; point ``DATABASE_URL`` at Postgres in prod (e.g.
Render Postgres) for durable, multi-restart storage. Everything downstream uses
the plain sync ``Session`` — FastAPI runs sync endpoints in a threadpool and the
run manager offloads its writes with ``asyncio.to_thread``, so the event loop is
never blocked.
"""

from __future__ import annotations

import os
from collections.abc import Iterator
from contextlib import contextmanager

from sqlmodel import Session, SQLModel, create_engine

_DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./afa.db")
# Render/Heroku hand out "postgres://"; SQLAlchemy wants "postgresql://".
if _DATABASE_URL.startswith("postgres://"):
    _DATABASE_URL = _DATABASE_URL.replace("postgres://", "postgresql://", 1)

_connect_args = {"check_same_thread": False} if _DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(_DATABASE_URL, connect_args=_connect_args)


def init_db() -> None:
    """Create tables (idempotent) and seed the shared demo workspace."""
    from afa.db import models  # noqa: F401 — register tables on the metadata

    SQLModel.metadata.create_all(engine)
    with Session(engine) as s:
        if s.get(models.Workspace, "demo") is None:
            s.add(models.Workspace(id="demo", name="Demo Workspace"))
            s.commit()


@contextmanager
def get_session() -> Iterator[Session]:
    with Session(engine) as session:
        yield session
