"""The scope allow-list must permit only the replica host."""

from __future__ import annotations

import pytest

from afa.safety.scope import ScopeError, ScopeGuard


def test_allows_configured_replica_host() -> None:
    guard = ScopeGuard.from_urls(["http://localhost:8001"])
    assert guard.is_allowed("http://localhost:8001/kyc/update")
    guard.check("http://localhost:8001/sim/swap")  # does not raise


def test_rejects_other_hosts() -> None:
    guard = ScopeGuard.from_urls(["http://localhost:8001"])
    for bad in [
        "http://evil.example.com/collect",
        "https://api.realbank.com/transfer",
        "http://127.0.0.1:8001/kyc",  # different host literal
        "file:///etc/passwd",
    ]:
        assert not guard.is_allowed(bad)
        with pytest.raises(ScopeError):
            guard.check(bad)


def test_port_specific_match() -> None:
    guard = ScopeGuard(["replica.local:8001"])
    assert guard.is_allowed("http://replica.local:8001/x")
    assert not guard.is_allowed("http://replica.local:9999/x")


def test_host_only_match_any_port() -> None:
    guard = ScopeGuard(["replica.local"])
    assert guard.is_allowed("http://replica.local/x")
    assert guard.is_allowed("http://replica.local:8001/x")
