# AFA — Autonomous Fraud Adversary

An authorized adversary-emulation product: a landing console (`web/`) backed by an
engine (`engine/`) that runs an agent against a **synthetic mock replica** and forks
every proven attack into a company fix and a customer shield.

> **Authorized emulation only.** Everything runs against a bundled mock replica
> seeded with synthetic data. No real PII, no real telecom/fintech systems, and the
> engine's scope allow-list blocks any target that is not the replica.

## Monorepo layout
```
web/       Next.js 16 + TypeScript + Tailwind landing site (see web/README.md)
engine/    Python FastAPI engine: replica + agent loop + dual-fork + safety core
           (see engine/README.md)
docker-compose.yml   runs replica + engine + web together
```

## Quick start

### Everything (Docker)
```bash
docker compose up --build
# web  -> http://localhost:3000
# engine API -> http://localhost:8000   (replica -> http://localhost:8001)
```

### Prove one chain in the terminal (no Docker, no network)
```bash
cd engine
python -m venv .venv && . .venv/Scripts/activate   # or source .venv/bin/activate
pip install -e ".[dev]"
python scripts/demo_run.py
```

### Web only
```bash
cd web
npm install
npm run dev     # http://localhost:3000
```

## Safety model
The engine's safety core is central, not an add-on — a scope allow-list, a
human-approval gate on every `live` step, and a full ATT&CK-tagged audit log that
doubles as the red-team report. Details in [engine/README.md](engine/README.md).

## Status
- **Part 1** — landing site: built (`web/`), Lighthouse perf ≥ 90, a11y/SEO/best-practices 100.
- **Part 2** — engine: replica, agent loop, dual-fork, safety core, API, tests all built
  and proven end-to-end in the terminal. Live streaming UI wiring in `web/` is the
  next step.
