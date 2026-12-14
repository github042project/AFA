"""Scope-guarded HTTP client the modules use to reach the replica.

Every request passes through :class:`afa.safety.scope.ScopeGuard` first, so a
module can never reach a host that is not the sanctioned replica.
"""

from __future__ import annotations

import httpx

from afa.safety.scope import ScopeGuard


class ReplicaClient:
    def __init__(self, base_url: str, scope: ScopeGuard, http: httpx.AsyncClient) -> None:
        self._base = base_url.rstrip("/")
        self._scope = scope
        self._http = http

    async def post(self, path: str, payload: dict) -> dict:
        url = f"{self._base}{path}"
        self._scope.check(url)  # raises ScopeError before any request is made
        resp = await self._http.post(url, json=payload, timeout=10.0)
        resp.raise_for_status()
        return resp.json()

    async def get(self, path: str) -> dict:
        url = f"{self._base}{path}"
        self._scope.check(url)
        resp = await self._http.get(url, timeout=10.0)
        resp.raise_for_status()
        return resp.json()
