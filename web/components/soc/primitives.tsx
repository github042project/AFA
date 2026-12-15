/** Shared SOC presentational atoms: chips, stat tiles, panels, and formatters.
 *  Pure (no hooks) so they compose in either a server or client subtree. */
import type { ReactNode } from "react";
import { ARCHETYPES } from "@/lib/data";

const ARCH_LABEL = new Map(ARCHETYPES.map((a) => [a.kind as string, a.name]));

export function archLabel(kind: string): string {
  return ARCH_LABEL.get(kind) ?? kind;
}

export function relativeTime(tsSeconds: number): string {
  const diff = Date.now() / 1000 - tsSeconds;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function duration(ms: number | null): string {
  if (ms == null) return "—";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

type Accent = "def" | "atk" | "safe" | "warn" | "muted" | "blue";

const TEXT: Record<Accent, string> = {
  def: "text-def",
  atk: "text-atk",
  safe: "text-safe",
  warn: "text-warn",
  blue: "text-blue",
  muted: "text-text",
};

export function StatTile({
  label,
  value,
  sub,
  accent = "def",
}: {
  label: string;
  value: string | number;
  sub?: string;
  accent?: Accent;
}) {
  return (
    <div className="glass-card hover-lift rounded-2xl p-4">
      <div className="font-mono text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className={`mt-1 text-[28px] font-semibold tabular-nums leading-none ${TEXT[accent]}`}>
        {value}
      </div>
      {sub ? <div className="mt-1.5 text-xs text-muted">{sub}</div> : null}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`glass-card hover-lift rounded-2xl p-4 ${className}`}>
      <header className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-mono text-[11px] uppercase tracking-wider text-muted">{title}</h2>
        {action}
      </header>
      {children}
    </section>
  );
}

const OUTCOME: Record<string, { label: string; cls: string }> = {
  takeover: { label: "Takeover", cls: "text-atk border-atk/40 bg-atk/10" },
  blocked: { label: "Blocked", cls: "text-def border-def/40 bg-def/10" },
  resisted: { label: "Resisted", cls: "text-safe border-safe/40 bg-safe/10" },
  halted: { label: "Halted", cls: "text-muted border-line bg-white/5" },
  error: { label: "Error", cls: "text-warn border-warn/40 bg-warn/10" },
};

export function OutcomeChip({ outcome }: { outcome: string }) {
  const s = OUTCOME[outcome] ?? { label: outcome, cls: "text-muted border-line" };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px] ${s.cls}`}
    >
      {s.label}
    </span>
  );
}

const SEVERITY: Record<string, string> = {
  critical: "text-atk border-atk/40 bg-atk/10",
  high: "text-warn border-warn/40 bg-warn/10",
  medium: "text-blue border-blue/40 bg-blue/10",
};

export function SeverityChip({ severity }: { severity: string }) {
  const cls = SEVERITY[severity] ?? "text-muted border-line";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px] uppercase ${cls}`}
    >
      {severity}
    </span>
  );
}

const KIND: Record<string, { label: string; color: string }> = {
  decision: { label: "Decision", color: "var(--blue)" },
  prompt: { label: "Plan", color: "var(--muted)" },
  action: { label: "Action", color: "var(--def)" },
  observation: { label: "Observation", color: "var(--safe)" },
  gate: { label: "Human gate", color: "var(--warn)" },
  fork: { label: "Dual-Fork", color: "var(--safe)" },
  error: { label: "Error", color: "var(--atk)" },
};

export function kindMeta(kind: string): { label: string; color: string } {
  return KIND[kind] ?? { label: kind, color: "var(--muted)" };
}

export function KindBadge({ kind }: { kind: string }) {
  const m = kindMeta(kind);
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-muted">
      <span className="inline-block h-2 w-2 rounded-full" style={{ background: m.color }} />
      {m.label}
    </span>
  );
}

/** The agent module a step belongs to, parsed from its "[module] …" prefix. */
export function stepModule(summary: string): string | null {
  const m = summary.match(/^\[([a-z_]+)\]/);
  return m ? m[1] : null;
}
