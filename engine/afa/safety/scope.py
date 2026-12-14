"""Scope allow-list: the agent may contact ONLY the replica host(s).

Any other target is rejected before a request is made. This is the hard boundary
that keeps an "adversary" confined to the sanctioned synthetic replica.
"""

from __future__ import annotations

from urllib.parse import urlparse


class ScopeError(RuntimeError):
    """Raised when a target outside the allow-list is attempted."""


class ScopeGuard:
    def __init__(self, allowed_hosts: list[str]) -> None:
        # Store host[:port] lowercased; an entry without a port matches any port.
        self._allowed: set[str] = {h.lower() for h in allowed_hosts if h}

    @classmethod
    def from_urls(cls, urls: list[str]) -> ScopeGuard:
        hosts: list[str] = []
        for u in urls:
            netloc = urlparse(u if "://" in u else f"//{u}").netloc or u
            if netloc:
                hosts.append(netloc.lower())
        return cls(hosts)

    def is_allowed(self, url: str) -> bool:
        parsed = urlparse(url if "://" in url else f"//{url}")
        if parsed.scheme and parsed.scheme not in ("http", "https"):
            return False
        host = parsed.hostname
        if not host:
            return False
        host = host.lower()
        port = parsed.port
        candidates = {host}
        if port is not None:
            candidates.add(f"{host}:{port}")
        return bool(candidates & self._allowed)

    def check(self, url: str) -> None:
        if not self.is_allowed(url):
            raise ScopeError(
                f"target '{url}' is out of scope; allowed hosts: {sorted(self._allowed)}"
            )

    @property
    def allowed(self) -> list[str]:
        return sorted(self._allowed)
