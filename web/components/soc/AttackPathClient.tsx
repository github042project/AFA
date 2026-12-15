"use client";

import { useEffect, useState } from "react";
import {
  getRuns,
  getRunRecord,
  type RunListItem,
  type RunRecord,
} from "@/lib/engine";
import { Panel, OutcomeChip, archLabel, relativeTime } from "./primitives";
import { KillChainTopology, StepTimeline } from "./KillChain";
import { StepDetail } from "./StepDetail";

export default function AttackPathClient() {
  const [runs, setRuns] = useState<RunListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [record, setRecord] = useState<RunRecord | null>(null);
  const [selectedSeq, setSelectedSeq] = useState<number | null>(null);

  useEffect(() => {
    const ac = new AbortController();
    getRuns({ limit: 50 }, ac.signal)
      .then((r) => {
        setRuns(r.items);
        setSelectedId((cur) => cur ?? r.items[0]?.id ?? null);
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

  const step = record?.steps.find((s) => s.seq === selectedSeq) ?? null;

  return (
    <div className="mx-auto max-w-[1180px]">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-text">Attack Path Explorer</h1>
        <p className="mt-1 text-sm text-muted">
          Replay any run as a kill chain — every step, technique, and piece of evidence the adversary
          recorded against the synthetic replica.
        </p>
      </header>

      {error ? (
        <Panel title="Attack paths">
          <p className="text-sm text-atk">
            {error}. The engine may be waking from sleep — reload in a moment.
          </p>
        </Panel>
      ) : runs === null ? (
        <div className="h-64 animate-pulse rounded-2xl border border-line bg-white/5" />
      ) : runs.length === 0 ? (
        <Panel title="Attack paths">
          <p className="text-sm text-muted">
            No runs recorded yet. Launch a drill from the Archetypes page, then return here to trace
            its path.
          </p>
        </Panel>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[256px_1fr]">
          <Panel title={`Runs · ${runs.length}`} className="lg:max-h-[600px] lg:overflow-auto">
            <ul className="space-y-1">
              {runs.map((r) => {
                const active = r.id === selectedId;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(r.id)}
                      className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                        active
                          ? "border-def/40 bg-def/10"
                          : "border-transparent hover:border-line hover:bg-white/5"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm text-text">{archLabel(r.archetype)}</span>
                        <OutcomeChip outcome={r.outcome} />
                      </span>
                      <span className="mt-0.5 flex items-center justify-between font-mono text-[10px] text-muted">
                        <span className="truncate">{r.profile_id}</span>
                        <span>{relativeTime(r.created_at)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Panel>

          <div className="min-w-0 space-y-4">
            <Panel title="Kill chain · attack path">
              {record ? (
                <KillChainTopology
                  steps={record.steps}
                  outcome={record.run.outcome}
                  onSelect={(s) => setSelectedSeq(s.seq)}
                />
              ) : (
                <div className="h-44 animate-pulse rounded-xl bg-white/5" />
              )}
            </Panel>
            <div className="grid gap-4 lg:grid-cols-2">
              <Panel title="Steps">
                {record ? (
                  <StepTimeline
                    steps={record.steps}
                    selectedSeq={selectedSeq ?? undefined}
                    onSelect={(s) => setSelectedSeq(s.seq)}
                  />
                ) : (
                  <div className="h-40 animate-pulse rounded-xl bg-white/5" />
                )}
              </Panel>
              <Panel title="Step detail">
                <StepDetail step={step} />
              </Panel>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
