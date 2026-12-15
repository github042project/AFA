"use client";

import { useEffect, useState } from "react";
import { ARCHETYPES } from "@/lib/data";
import {
  getRuns,
  getRunRecord,
  type RunListItem,
  type RunQuery,
  type RunRecord,
} from "@/lib/engine";
import { Panel, OutcomeChip, archLabel, relativeTime, duration } from "./primitives";
import { StepTimeline } from "./KillChain";
import { StepDetail } from "./StepDetail";

const OUTCOMES = ["takeover", "blocked", "resisted", "halted", "error"];
const BTN =
  "rounded-lg border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-wide text-muted transition hover:border-def/50 hover:text-def disabled:opacity-40";

function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function runsToCsv(rows: RunListItem[]): string {
  const head = [
    "id",
    "archetype",
    "profile_id",
    "outcome",
    "status",
    "step_count",
    "techniques",
    "created_at",
  ];
  const esc = (v: unknown) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [head.join(",")];
  for (const r of rows) {
    lines.push(
      [
        r.id,
        r.archetype,
        r.profile_id,
        r.outcome,
        r.status,
        r.step_count,
        r.techniques.join("|"),
        new Date(r.created_at * 1000).toISOString(),
      ]
        .map(esc)
        .join(","),
    );
  }
  return lines.join("\n");
}

function toUnix(d: string, endOfDay = false): number | undefined {
  if (!d) return undefined;
  const base = Math.floor(new Date(`${d}T00:00:00`).getTime() / 1000);
  return endOfDay ? base + 86399 : base;
}

export default function AuditClient() {
  const [q, setQ] = useState("");
  const [archetype, setArchetype] = useState("");
  const [outcome, setOutcome] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [runs, setRuns] = useState<RunListItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [record, setRecord] = useState<RunRecord | null>(null);
  const [selectedSeq, setSelectedSeq] = useState<number | null>(null);

  function search(query: RunQuery, signal?: AbortSignal) {
    setError(null);
    return getRuns({ limit: 100, ...query }, signal)
      .then((r) => {
        setRuns(r.items);
        setTotal(r.total);
      })
      .catch((e: unknown) => {
        if ((e as { name?: string })?.name !== "AbortError") setError("Engine unreachable");
      });
  }

  useEffect(() => {
    const ac = new AbortController();
    getRuns({ limit: 100 }, ac.signal)
      .then((r) => {
        setRuns(r.items);
        setTotal(r.total);
      })
      .catch((e: unknown) => {
        if ((e as { name?: string })?.name !== "AbortError") setError("Engine unreachable");
      });
    return () => ac.abort();
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    const ac = new AbortController();
    getRunRecord(selectedId, ac.signal)
      .then((rec) => {
        setRecord(rec);
        setSelectedSeq(null);
      })
      .catch(() => {});
    return () => ac.abort();
  }, [selectedId]);

  function onSearch() {
    setRuns(null);
    setSelectedId(null);
    setRecord(null);
    search({
      q: q.trim() || undefined,
      archetype: archetype || undefined,
      outcome: outcome || undefined,
      createdAfter: toUnix(from),
      createdBefore: toUnix(to, true),
    });
  }

  function onReset() {
    setQ("");
    setArchetype("");
    setOutcome("");
    setFrom("");
    setTo("");
    setRuns(null);
    setSelectedId(null);
    setRecord(null);
    search({});
  }

  const step = record?.steps.find((s) => s.seq === selectedSeq) ?? null;

  return (
    <div className="mx-auto max-w-[1180px]">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-text">
          Audit &amp; Investigation Center
        </h1>
        <p className="mt-1 text-sm text-muted">
          Every simulation is an append-only record. Search, filter, open any run for its full step
          trail, and export for evidence.
        </p>
      </header>

      <Panel title="Filters" className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted">Search</span>
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") onSearch();
              }}
              placeholder="run id, objective, profile…"
              className="w-56 rounded-lg border border-line bg-black/20 px-2.5 py-1.5 text-sm text-text outline-none focus:border-def/50"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted">
              Archetype
            </span>
            <select
              value={archetype}
              onChange={(e) => setArchetype(e.target.value)}
              className="rounded-lg border border-line bg-black/20 px-2.5 py-1.5 text-sm text-text outline-none focus:border-def/50"
            >
              <option value="">All</option>
              {ARCHETYPES.map((a) => (
                <option key={a.kind} value={a.kind}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted">Outcome</span>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="rounded-lg border border-line bg-black/20 px-2.5 py-1.5 text-sm text-text capitalize outline-none focus:border-def/50"
            >
              <option value="">All</option>
              {OUTCOMES.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted">From</span>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="rounded-lg border border-line bg-black/20 px-2.5 py-1.5 text-sm text-text outline-none focus:border-def/50"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wide text-muted">To</span>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="rounded-lg border border-line bg-black/20 px-2.5 py-1.5 text-sm text-text outline-none focus:border-def/50"
            />
          </label>
          <button type="button" onClick={onSearch} className={BTN}>
            Search
          </button>
          <button type="button" onClick={onReset} className={BTN}>
            Reset
          </button>
        </div>
      </Panel>

      <Panel
        title={runs ? `Results · ${total}` : "Results"}
        action={
          <button
            type="button"
            disabled={!runs || runs.length === 0}
            onClick={() => runs && download("afa-audit.csv", runsToCsv(runs), "text/csv")}
            className={BTN}
          >
            Export CSV
          </button>
        }
      >
        {error ? (
          <p className="text-sm text-atk">{error}. The engine may be waking — try again shortly.</p>
        ) : runs === null ? (
          <div className="h-40 animate-pulse rounded-xl bg-white/5" />
        ) : runs.length === 0 ? (
          <p className="text-sm text-muted">No runs match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-wide text-muted">
                  <th className="py-2 pr-3 font-normal">Archetype</th>
                  <th className="py-2 pr-3 font-normal">Target</th>
                  <th className="py-2 pr-3 font-normal">Outcome</th>
                  <th className="py-2 pr-3 font-normal">Steps</th>
                  <th className="py-2 pr-3 font-normal">Techniques</th>
                  <th className="py-2 pr-3 font-normal">When</th>
                </tr>
              </thead>
              <tbody>
                {runs.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`cursor-pointer border-b border-line/50 transition hover:bg-white/5 ${
                      r.id === selectedId ? "bg-def/10" : ""
                    }`}
                  >
                    <td className="py-2 pr-3 text-text">{archLabel(r.archetype)}</td>
                    <td className="py-2 pr-3 font-mono text-xs text-muted">{r.profile_id}</td>
                    <td className="py-2 pr-3">
                      <OutcomeChip outcome={r.outcome} />
                    </td>
                    <td className="py-2 pr-3 tabular-nums text-muted">{r.step_count}</td>
                    <td className="py-2 pr-3 tabular-nums text-muted">{r.techniques.length}</td>
                    <td className="py-2 pr-3 text-muted">{relativeTime(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {selectedId ? (
        <Panel
          title="Investigation"
          className="mt-4"
          action={
            record ? (
              <button
                type="button"
                onClick={() =>
                  download(
                    `afa-run-${record.run.id}.json`,
                    JSON.stringify(record, null, 2),
                    "application/json",
                  )
                }
                className={BTN}
              >
                Download JSON
              </button>
            ) : null
          }
        >
          {record ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm">
                <span className="text-text">{archLabel(record.run.archetype)}</span>
                <OutcomeChip outcome={record.run.outcome} />
                <span className="font-mono text-xs text-muted">{record.run.profile_id}</span>
                <span className="text-xs text-muted">
                  {record.run.step_count} steps · {duration(record.run.duration_ms)} ·{" "}
                  {relativeTime(record.run.created_at)}
                </span>
                <span className="font-mono text-[10px] text-muted">{record.run.id}</span>
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <StepTimeline
                  steps={record.steps}
                  selectedSeq={selectedSeq ?? undefined}
                  onSelect={(s) => setSelectedSeq(s.seq)}
                />
                <div className="rounded-xl border border-line p-3">
                  <StepDetail step={step} />
                </div>
              </div>
            </div>
          ) : (
            <div className="h-40 animate-pulse rounded-xl bg-white/5" />
          )}
        </Panel>
      ) : null}
    </div>
  );
}
