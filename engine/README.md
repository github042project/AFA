# AFA Engine — Autonomous Fraud Adversary

An **authorized adversary-emulation** service. It runs an agent loop that attacks a
**mock replica** of a customer journey seeded with **synthetic** data, then emits a
company detection rule and a customer inoculation drill from each proven chain.

> Everything is synthetic. There is **no real PII**, no real telecom/fintech
> integration, and **no network call ever leaves the replica** — a scope allow-list
> blocks any other host before a request is made.

## Architecture

```
afa/
  replica/        Mock target: 4 fake flows (/kyc/update, /recharge, /upi/link, /sim/swap)
    app.py          FastAPI app; each flow has a toggleable weakness
    store.py        synthetic profiles + weakness flags (in memory)
    fixtures/       profiles.json  (synthetic customers)
  agent/          Adversary-twin loop
    loop.py         plan -> act -> observe -> adapt until success or stop
    planner.py      next-step state machine (LLM-driven when a key is set)
    module.py       Module interface (plan/act/observe) + RunContext
    modules/        recon, social_engineering (gated lure gen), account_takeover
    client.py       scope-guarded HTTP client (the only way to reach the replica)
    llm.py          Anthropic provider + deterministic offline provider
  fork/           Dual-fork output: company_fix + customer_shield
  safety/         scope.py (allow-list), gate.py (human gate), audit.py (report)
  api/            FastAPI surface + in-memory run manager
  attack.py       MITRE ATT&CK tags applied to every step
tests/            chain, scope, gate, api
scripts/demo_run.py   end-to-end terminal proof (no servers, no network)
```

### Agent loop
A clean typed **state machine** (LangGraph was optional per the brief; this is
lighter and fully testable). Each step maps to a MITRE ATT&CK technique and is
recorded in the audit log. The planner *adapts*: a blocked takeover is retried,
which trips the replica's retry-bypass weakness.

### Modules
- **recon** (`T1589`) — correlate the leaked number to a synthetic customer and
  probe the replica's weakness posture. Not gated.
- **social_engineering** (`T1566`) — the lure generator. Flagged **live**, so it
  **always pauses at the human gate**. Produces a short, watermarked `[DRILL]`
  training lure (never a deployable script). A convinced *synthetic* victim
  "discloses" the seeded synthetic credential.
- **account_takeover** (`T1531` / `T1451`) — exploits the replica flow for the
  archetype using the disclosed synthetic credentials. Only ever touches the
  replica.

## Safety model (wired through every run)
1. **Scope allow-list** (`safety/scope.py`) — the agent may reach only the
   configured replica host; any other target raises `ScopeError` *before* a
   request is made. Enforced in the one HTTP client all modules share.
2. **Human-approval gate** (`safety/gate.py`) — any `live` step blocks until an
   explicit `approve`/`reject`. A reject halts the run with no fork emitted.
3. **Audit log** (`safety/audit.py`) — every decision, prompt, action and
   observation is appended (in memory + JSON Lines), ATT&CK-tagged. The ordered
   log **is** the auto-generated red-team report (`GET /runs/{id}` → `report`).

## API
| Method | Path | Purpose |
|---|---|---|
| `POST` | `/runs` | start a run `{ objective, archetype, profile? }` → `run_id` |
| `GET`  | `/runs/{id}/stream` | SSE stream of each kill-chain step, live |
| `POST` | `/runs/{id}/approve` | satisfy the human gate `{ decision, note? }` |
| `GET`  | `/runs/{id}` | final result: both fork artifacts + audit report |
| `GET`  | `/profiles` | synthetic target segments (age band, tenure, susceptibility) — no secrets |
| `GET`  | `/defenses` | current replica weakness flags + which one each archetype exploits |
| `POST` | `/defenses` | toggle one weakness `{ key, enabled }` (ship / reopen a fix) |
| `GET`  | `/health` | status + the active scope allow-list |

### Harden-and-re-run loop
`/defenses` is what makes the console interactive: after a successful run, ship the
fix (`POST /defenses {key, enabled:false}`) to close the weakness that chain
exploited, then start the same run again and watch the takeover get **blocked by
defence** — no fork emitted. Reopen the weakness to compare. This is the product's
whole thesis in one gesture: find the hole, ship the fix, prove it's closed.

### Target segments
Each run targets one synthetic profile with a modelled `susceptibility`. The
social-engineering step only yields credentials when susceptibility clears a
threshold (0.4), so a low-risk segment (the 18-34 persona at 0.29) **resists the
lure** and the chain stalls before takeover — even with the weakness open. The UI's
target picker re-runs the same attack against a different profile to compare who
falls and who doesn't.

`archetype` ∈ `arrest | sim | kyc | upi | courier | loan`.

## Run it

### Terminal proof (no servers, no network)
```bash
cd engine
python -m venv .venv && . .venv/Scripts/activate   # or source .venv/bin/activate
pip install -e ".[dev]"
python scripts/demo_run.py        # one full chain, auto-approves the gate
```

### Services (local)
```bash
uvicorn afa.replica.app:app --port 8001      # terminal 1: mock replica
uvicorn afa.api.app:app --port 8000          # terminal 2: engine API
```
Set `AFA_REPLICA_BASE_URL=http://localhost:8001` (see `.env.example`).

### Everything together
```bash
docker compose up --build    # from the repo root: replica + engine + web
```

### Tests & lint
```bash
pytest          # chain completes; scope + gate have unit tests (17 tests)
ruff check .
```

## LLM
`AFA_LLM_PROVIDER=anthropic` with `ANTHROPIC_API_KEY` set uses Claude for the
planner's reasoning and to sharpen the lure + summary text. With
`AFA_LLM_PROVIDER=none` (the default) a deterministic planner runs, so the demo,
compose and tests all work fully offline. The LLM never has network access to
anything but the Anthropic API; it never reaches the replica.

## What's mocked
- Customers, phone numbers, OTPs and security answers are **synthetic fixtures**.
- The four "flows" are fakes that return structured outcomes; no real KYC, SIM,
  UPI or recharge system is contacted.
- A "successful" social-engineering step does not phish a real person — it stands
  in for a consenting drill and yields the seeded synthetic credential.
