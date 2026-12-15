"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { type Dashboard, getDashboard } from "@/lib/engine";
import { BarList, Donut, Gauge, Legend, TrendChart } from "./charts";
import { archLabel, Panel, StatTile } from "./primitives";
import { RunsTable } from "./RunsTable";
import ThreatMap from "./ThreatMap";

export default function DashboardClient() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // No synchronous setState here, so it is safe to call straight from the effect.
  const fetchData = useCallback(async (signal?: AbortSignal) => {
    try {
      setData(await getDashboard(signal));
      setError(null);
    } catch (e) {
      if ((e as { name?: string })?.name === "AbortError") return;
      setError(e instanceof Error ? e.message : "could not reach the engine");
    } finally {
      setLoading(false);
    }
  }, []);

  // Manual refresh runs from an event handler, where setState is fine.
  const refresh = useCallback(() => {
    setLoading(true);
    setError(null);
    void fetchData();
  }, [fetchData]);

  // Fetch on mount. Using the promise form (setState only in .then/.catch/.finally
  // callbacks) keeps this clear of the no-setState-in-effect rule.
  useEffect(() => {
    const ac = new AbortController();
    getDashboard(ac.signal)
      .then((d) => {
        setData(d);
        setError(null);
      })
      .catch((e: unknown) => {
        if ((e as { name?: string })?.name !== "AbortError")
          setError(e instanceof Error ? e.message : "could not reach the engine");
      })
      .finally(() => setLoading(false));
    return () => ac.abort();
  }, []);

  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">SOC Command Center</h1>
          <p className="mt-1 text-sm text-muted">
            Live from your simulation records — every metric is computed from real runs.
          </p>
        </div>
        <button type="button" onClick={refresh} className="btn-ghost" disabled={loading}>
          {loading ? "Refreshing…" : "↻ Refresh"}
        </button>
      </div>

      {error ? (
        <ErrorCard message={error} onRetry={refresh} />
      ) : loading && !data ? (
        <SkeletonGrid />
      ) : data && !data.has_data ? (
        <EmptyState />
      ) : data ? (
        <Grid data={data} />
      ) : null}
    </div>
  );
}

function Grid({ data }: { data: Dashboard }) {
  const t = data.totals;
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Defence posture">
          <Gauge value={t.defense_effectiveness} caption="blocked vs. succeeded attacks" />
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-lg font-semibold tabular-nums text-def">{t.blocked_attacks}</div>
              <div className="font-mono text-[10px] uppercase tracking-wide text-muted">Blocked</div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums text-safe">{t.resisted}</div>
              <div className="font-mono text-[10px] uppercase tracking-wide text-muted">
                Resisted
              </div>
            </div>
            <div>
              <div className="text-lg font-semibold tabular-nums text-atk">
                {t.successful_attacks}
              </div>
              <div className="font-mono text-[10px] uppercase tracking-wide text-muted">
                Takeover
              </div>
            </div>
          </div>
        </Panel>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:col-span-2">
          <StatTile label="Simulations" value={t.simulations} accent="muted" />
          <StatTile label="Successful attacks" value={t.successful_attacks} accent="atk" />
          <StatTile label="Blocked" value={t.blocked_attacks} accent="def" />
          <StatTile label="Resisted" value={t.resisted} accent="safe" />
          <StatTile label="Open vulnerabilities" value={t.open_vulnerabilities} accent="warn" />
          <StatTile label="Critical findings" value={t.critical_findings} accent="atk" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title="Outcome split">
          <Donut
            centerValue={t.simulations}
            centerLabel="simulations"
            segments={[
              { label: "Takeover", value: t.successful_attacks, color: "var(--atk)" },
              { label: "Blocked", value: t.blocked_attacks, color: "var(--def)" },
              { label: "Resisted", value: t.resisted, color: "var(--safe)" },
            ]}
          />
        </Panel>
        <Panel
          title="14-day outcome trend"
          className="lg:col-span-2"
          action={
            <Legend
              items={[
                { label: "Takeover", color: "var(--atk)" },
                { label: "Blocked", color: "var(--def)" },
                { label: "Resisted", color: "var(--safe)" },
              ]}
            />
          }
        >
          <TrendChart data={data.trend} />
        </Panel>
      </div>

      <Panel title="Targeted countries · last 3 months">
        <ThreatMap />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Fraud archetype distribution">
          <BarList
            items={data.archetype_distribution.map((a) => ({
              label: archLabel(a.archetype),
              value: a.count,
            }))}
          />
        </Panel>
        <Panel title="Most exploited weaknesses">
          <BarList
            color="var(--atk)"
            items={data.most_exploited_weaknesses.map((w) => ({ label: w.title, value: w.count }))}
          />
        </Panel>
      </div>

      <Panel
        title="Recent simulations"
        action={
          <Link href="/archetypes" className="btn-ghost">
            Run a drill
          </Link>
        }
      >
        <RunsTable runs={data.recent_runs} />
      </Panel>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="glass rounded-2xl px-6 py-14 text-center">
      <h2 className="text-lg font-semibold">No simulation data yet</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        The SOC dashboard fills in from real runs — nothing is pre-populated. Run your first drill
        against the synthetic replica to see metrics, trends and findings appear here.
      </p>
      <Link href="/archetypes" className="btn-primary mt-5 inline-block">
        Run your first drill
      </Link>
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="glass rounded-2xl px-6 py-12 text-center">
      <h2 className="text-lg font-semibold text-warn">Engine unreachable</h2>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">
        Couldn&apos;t load dashboard data ({message}). If the engine is on a free host it may be
        waking from sleep — give it a few seconds and retry.
      </p>
      <button type="button" onClick={onRetry} className="btn-ghost mt-5">
        ↻ Retry
      </button>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="glass h-[92px] animate-pulse rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="glass h-48 animate-pulse rounded-2xl" />
        <div className="glass h-48 animate-pulse rounded-2xl lg:col-span-2" />
      </div>
    </div>
  );
}
