"""The engine API. Run with: uvicorn afa.api.app:app --port 8000"""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sse_starlette.sse import EventSourceResponse

from afa.api.manager import RunManager
from afa.api.models import ApproveRequest, RunCreated, RunRequest, RunResult
from afa.config import get_settings
from afa.db import repo
from afa.db.session import get_session, init_db


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    init_db()
    settings = get_settings()
    http = httpx.AsyncClient()
    app.state.manager = RunManager(settings, http)
    try:
        yield
    finally:
        await http.aclose()


app = FastAPI(title="AFA Engine", version="0.1.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # dev: the local web app. Tighten for any real deployment.
    allow_methods=["*"],
    allow_headers=["*"],
)


def _mgr(app: FastAPI) -> RunManager:
    return app.state.manager


class DefenseUpdate(BaseModel):
    key: str
    enabled: bool


@app.get("/profiles")
async def list_profiles() -> list:
    return await _mgr(app).list_profiles()


@app.get("/defenses")
async def get_defenses() -> dict:
    return await _mgr(app).get_defenses()


@app.post("/defenses")
async def set_defense(req: DefenseUpdate) -> dict:
    try:
        return await _mgr(app).set_defense(req.key, req.enabled)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/dashboard")
def dashboard() -> dict:
    """Aggregated SOC metrics, computed from persisted run records."""
    with get_session() as s:
        return repo.dashboard_metrics(s)


@app.get("/runs")
def list_runs(
    limit: int = 20,
    offset: int = 0,
    archetype: str | None = None,
    status: str | None = None,
    outcome: str | None = None,
    q: str | None = None,
    created_after: float | None = None,
    created_before: float | None = None,
) -> dict:
    """Paginated, filterable list of persisted runs (most recent first)."""
    limit = max(1, min(limit, 100))
    offset = max(0, offset)
    with get_session() as s:
        items, total = repo.list_runs(
            s,
            limit=limit,
            offset=offset,
            archetype=archetype,
            status=status,
            outcome=outcome,
            q=q,
            created_after=created_after,
            created_before=created_before,
        )
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@app.get("/findings")
def list_findings(status: str | None = None, severity: str | None = None) -> list[dict]:
    with get_session() as s:
        return repo.list_findings(s, status=status, severity=severity)


@app.get("/runs/{run_id}/steps")
def run_steps(run_id: str) -> list[dict]:
    """Persisted, ordered steps for one run (for the attack-path explorer)."""
    with get_session() as s:
        return repo.run_steps(s, run_id)


@app.get("/runs/{run_id}/record")
def run_record(run_id: str) -> dict:
    """Durable run detail + ordered steps (attack-path explorer + audit view)."""
    with get_session() as s:
        run = repo.get_run(s, run_id)
        if run is None:
            raise HTTPException(status_code=404, detail="unknown run")
        steps = repo.run_steps(s, run_id)
    return {"run": run, "steps": steps}


@app.get("/health")
def health() -> dict:
    s = get_settings()
    return {
        "ok": True,
        "service": "engine",
        "llm_provider": s.llm_provider,
        "allowed_hosts": _mgr(app).scope.allowed,
    }


@app.post("/runs", response_model=RunCreated)
async def create_run(req: RunRequest) -> RunCreated:
    mgr = _mgr(app)
    state = mgr.create(req.objective, req.archetype, req.profile)
    await mgr.start(state.ctx.run_id)
    return RunCreated(
        run_id=state.ctx.run_id,
        status=state.run.status,
        objective=state.request["objective"],
        archetype=state.request["archetype"],
        profile=state.request["profile"],
    )


@app.get("/runs/{run_id}/stream")
async def stream_run(run_id: str) -> EventSourceResponse:
    mgr = _mgr(app)
    state = mgr.runs.get(run_id)
    if not state:
        raise HTTPException(status_code=404, detail="unknown run")

    async def events() -> AsyncIterator[dict]:
        while True:
            item = await state.queue.get()
            if item is None:
                yield {"event": "end", "data": "{}"}
                return
            import json

            yield {"event": item.get("kind", "step"), "data": json.dumps(item)}

    return EventSourceResponse(events())


@app.post("/runs/{run_id}/approve")
async def approve_run(run_id: str, req: ApproveRequest) -> dict:
    mgr = _mgr(app)
    if run_id not in mgr.runs:
        raise HTTPException(status_code=404, detail="unknown run")
    ok = mgr.approve(run_id, req.decision, req.note)
    if not ok:
        raise HTTPException(status_code=409, detail="no gate awaiting approval")
    return {"ok": True, "decision": req.decision}


@app.get("/runs/{run_id}", response_model=RunResult)
async def get_run(run_id: str) -> RunResult:
    mgr = _mgr(app)
    res = mgr.result(run_id)
    if res is None:
        raise HTTPException(status_code=404, detail="unknown run")
    return RunResult(**res)


# Convenience for `docker-compose`/local: wait for a run to finish (used by tests).
async def wait_done(run_id: str, timeout: float = 15.0) -> None:
    state = _mgr(app).runs[run_id]
    await asyncio.wait_for(state.done.wait(), timeout=timeout)
