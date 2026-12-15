"""Single-container entrypoint: run the replica and the engine API together.

For hosting the whole engine as ONE service (Render, Fly, Railway, Cloud Run, a
VPS, ...). The replica binds a private loopback port; the engine binds the public
``$PORT`` and reaches the replica over localhost — exactly the two-service wiring
used in dev and in docker-compose, just inside one container. If either process
exits, we bring the other down so the platform restarts the container cleanly.
"""

from __future__ import annotations

import os
import signal
import subprocess
import sys
import time
import urllib.request

PORT = os.environ.get("PORT", "8000")
REPLICA_PORT = os.environ.get("AFA_REPLICA_PORT", "8001")

# The engine talks to the replica over loopback; scope stays pinned to this host.
os.environ.setdefault("AFA_REPLICA_BASE_URL", f"http://127.0.0.1:{REPLICA_PORT}")
# Audit logs go somewhere writable on an ephemeral host.
os.environ.setdefault("AFA_AUDIT_DIR", "/tmp/afa-audit")


def _uvicorn(target: str, host: str, port: str) -> subprocess.Popen:
    cmd = [sys.executable, "-m", "uvicorn", target, "--host", host, "--port", port]
    cmd += ["--log-level", "warning"]
    return subprocess.Popen(cmd)


def main() -> int:
    replica = _uvicorn("afa.replica.app:app", "127.0.0.1", REPLICA_PORT)

    # Wait for the replica to answer before starting the engine.
    for _ in range(60):
        if replica.poll() is not None:
            sys.stderr.write("replica exited during startup\n")
            return 1
        try:
            urllib.request.urlopen(f"http://127.0.0.1:{REPLICA_PORT}/health", timeout=1)
            break
        except Exception:  # noqa: BLE001 — just polling until it is up
            time.sleep(0.3)

    engine = _uvicorn("afa.api.app:app", "0.0.0.0", PORT)
    procs = [replica, engine]

    def shutdown(*_: object) -> None:
        for p in procs:
            if p.poll() is None:
                p.terminate()

    signal.signal(signal.SIGTERM, shutdown)
    signal.signal(signal.SIGINT, shutdown)

    try:
        while True:
            time.sleep(1)
            if any(p.poll() is not None for p in procs):
                break
    finally:
        shutdown()
        for p in procs:
            try:
                p.wait(timeout=5)
            except Exception:  # noqa: BLE001
                p.kill()

    return engine.returncode or replica.returncode or 0


if __name__ == "__main__":
    raise SystemExit(main())
