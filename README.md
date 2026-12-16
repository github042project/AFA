<div align="center">

# 🛡️ AFA — Autonomous Fraud Adversary

### Hunt the fraud **first.**

An autonomous adversary that attacks a **sanctioned synthetic replica** of the customer journey,
finds tomorrow's scam today, and forks every proven attack into a **company fix** and a **customer shield** — zero analyst in the loop, zero delay.

<br/>

[![Live Demo](https://img.shields.io/badge/▶_Live_Demo-afa--pearl.vercel.app-22d3ee?style=for-the-badge&labelColor=0b141b)](https://afa-pearl.vercel.app)
[![SOC Console](https://img.shields.io/badge/◳_SOC_Console-/app-ff3b5c?style=for-the-badge&labelColor=0b141b)](https://afa-pearl.vercel.app/app)

<br/>

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=next.js&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232a?style=flat-square&logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)
![Python](https://img.shields.io/badge/Python_3.12-3776ab?style=flat-square&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white)
![MITRE ATT&CK](https://img.shields.io/badge/MITRE_ATT%26CK-tagged-c7303a?style=flat-square)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Render-46e3b7?style=flat-square&logo=render&logoColor=black)

<br/>
<br/>

<img src="docs/screenshots/landing.webp" alt="AFA landing — Hunt the fraud first" width="880"/>

</div>

---

> [!IMPORTANT]
> **Authorized emulation only.** Everything runs against a bundled **mock replica** seeded with
> **synthetic** data. No real PII, no real telecom/fintech systems, and the engine's scope
> allow-list blocks any target that is not the replica. A **human-approval gate** sits on every
> live step, and an **append-only, ATT&CK-tagged audit log** doubles as the red-team report.

---

## ✨ What it does

<table>
<tr>
<td width="50%" valign="top">

### 🎯 Autonomous adversary
A **plan → act → observe → adapt** agent loop drives recon, social engineering, and account
takeover against the replica until a chain succeeds or safety stops it.

</td>
<td width="50%" valign="top">

### 🍴 One engine, two shields
Every proven attack **forks instantly** — a deploy-ready detection rule for the enterprise and a
segment-tuned inoculation drill for the subscriber.

</td>
</tr>
<tr>
<td width="50%" valign="top">

### 🧭 MITRE ATT&CK everywhere
Every step is tagged with its technique and tactic, so a run reads as a proper kill chain — not a
log dump.

</td>
<td width="50%" valign="top">

### 🔒 Safety as the core
Scope allow-list + human gate + full audit aren't bolt-ons — they're the center of the engine.

</td>
</tr>
</table>

<div align="center">

<img src="docs/screenshots/dual-fork.png" alt="Dual-fork — company fix and customer shield from one proven chain" width="880"/>

<em>One proven SIM-swap chain, forked live into a deploy-ready detection rule <strong>and</strong> a customer inoculation drill.</em>

</div>

---

## 🖥️ The SOC Command Center

A full analyst console lives at [`/app`](https://afa-pearl.vercel.app/app) — reachable from the
**SOC Console** button in the header on every page.

<div align="center">

<img src="docs/screenshots/dashboard.png" alt="SOC Command Center dashboard — defence posture gauge, KPIs, and targeted-countries map" width="880"/>

<em>Live dashboard — defence-posture gauge, KPIs, outcome split, and the targeted-countries map, all from real run records.</em>

<br/>
<br/>

<img src="docs/screenshots/attack-paths.png" alt="Attack Path Explorer — kill chain and step timeline" width="880"/>

<em>Attack Path Explorer — every run replayed as a MITRE ATT&CK-tagged kill chain, step by step.</em>

</div>

| View | What it shows |
|------|---------------|
| **📊 Dashboard** | Live defence-posture gauge, outcome split, 14-day trend, archetype distribution — all from **real run records** |
| **🗺️ Targeted Countries** | An animated world map of where each scam archetype operates, lit by **real last-90-day simulation volume**, filterable per crime |
| **🕸️ Attack Path Explorer** | Replays any run as a network-topology kill chain — every step, technique, and piece of evidence |
| **📋 Audit / Investigation Center** | Filterable, exportable (CSV / JSON) append-only record of every run |

> Metrics are always **real** — sourced from durable run records. Empty state reads
> "Not enough data yet" rather than faking impressive numbers.

---

## 🎭 Scam archetypes modelled

| Archetype | The scam |
|-----------|----------|
| 🚨 **Digital Arrest** | Fake police video-call extortion loop |
| 📱 **SIM Swap** | Port-out account-takeover chain |
| 🪪 **KYC Expiry** | Smishing for credential theft |
| 💸 **UPI Refund** | Reverse-payment social trick |
| 📦 **Courier Scam** | Fake parcel customs-fee lure |
| 🏦 **Loan App** | Predatory data-harvest install |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    subgraph WEB["🌐 web/ · Next.js 16"]
        LANDING["Landing site"]
        SOC["SOC Command Center"]
    end

    subgraph ENGINE["⚙️ engine/ · FastAPI"]
        AGENT["Adversary agent loop<br/>plan → act → observe → adapt"]
        SAFETY{{"🔒 Safety core<br/>scope · gate · audit"}}
        FORK["🍴 Dual-fork<br/>company fix + customer shield"]
    end

    REPLICA["🎯 Synthetic replica<br/>KYC · Recharge · UPI · SIM swap"]

    WEB -->|REST / SSE| ENGINE
    AGENT --> SAFETY
    SAFETY -->|allow-listed only| REPLICA
    AGENT --> FORK
    SAFETY -.->|ATT&CK-tagged log| SOC
```

```mermaid
sequenceDiagram
    participant A as 🤖 Agent
    participant S as 🔒 Safety core
    participant R as 🎯 Replica
    participant F as 🍴 Dual-fork
    A->>S: propose next step
    S->>S: scope check + human gate
    S->>R: allow-listed request
    R-->>A: observation
    A->>A: adapt plan
    Note over A,R: repeat until chain proven or stopped
    A->>F: proven chain
    F-->>A: company fix + customer shield
```

---

## 🚀 Quick start

### Everything (Docker)
```bash
docker compose up --build
# web         → http://localhost:3000
# engine API  → http://localhost:8000   (replica → http://localhost:8001)
```

### Prove one chain in the terminal — no Docker, no network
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

---

## 📁 Project structure

```
AFA/
├── web/            Next.js 16 · TypeScript · Tailwind v4 — landing site + SOC console
│   ├── app/          routes (/, /app dashboard, attack-paths, audit, …)
│   ├── components/   Hero, DualFork, SOC charts, ThreatMap, KillChain …
│   └── lib/          engine client + pre-projected world map
├── engine/         Python FastAPI — replica + agent loop + dual-fork + safety
│   ├── afa/replica/  mock target flows (toggleable weaknesses)
│   ├── afa/agent/    plan→act→observe loop + scope-guarded client
│   ├── afa/fork/     company_fix + customer_shield
│   ├── afa/safety/   scope · gate · audit
│   └── afa/attack.py MITRE ATT&CK tagging
└── docker-compose.yml   replica + engine + web together
```

---

## 🛰️ Deployment

| Piece | Host | URL |
|-------|------|-----|
| Frontend + SOC console | **Vercel** | [afa-pearl.vercel.app](https://afa-pearl.vercel.app) |
| Engine API | **Render** | afa-engine.onrender.com |

---

<div align="center">

**Built for authorized red-teaming.** Synthetic replica · human gate · full audit.

<sub>🛡️ Hunt the fraud first.</sub>

</div>
