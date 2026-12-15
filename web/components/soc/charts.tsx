/** Dependency-free SVG charts for the SOC dashboard — SSR-safe, themed off the
 *  CSS color tokens so they match the rest of AFA. */
import type { TrendPoint } from "@/lib/engine";

export function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-3">
      {items.map((i) => (
        <span
          key={i.label}
          className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-muted"
        >
          <span className="inline-block h-2 w-2 rounded-sm" style={{ background: i.color }} />
          {i.label}
        </span>
      ))}
    </div>
  );
}

/** 14-day stacked-column trend of run outcomes. */
export function TrendChart({ data }: { data: TrendPoint[] }) {
  const W = 560;
  const H = 150;
  const pad = 8;
  const n = Math.max(1, data.length);
  const max = Math.max(1, ...data.map((d) => d.total));
  const bw = (W - pad * 2) / n;
  const barW = Math.min(bw * 0.6, 22);
  const scale = (v: number) => ((H - 24) * v) / max;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-40 w-full" preserveAspectRatio="none" role="img">
      <line x1={pad} y1={H - 18} x2={W - pad} y2={H - 18} stroke="var(--line)" strokeWidth={1} />
      {data.map((d, i) => {
        const x = pad + i * bw + (bw - barW) / 2;
        let y = H - 18;
        const segs = [
          { v: d.blocked, c: "var(--def)" },
          { v: d.resisted, c: "var(--safe)" },
          { v: d.takeover, c: "var(--atk)" },
        ];
        return (
          <g key={d.date}>
            <title>{`${d.date}: ${d.total} run(s)`}</title>
            {segs.map((s, si) => {
              const h = scale(s.v);
              if (h <= 0) return null;
              y -= h;
              return (
                <rect key={si} x={x} y={y} width={barW} height={h} rx={1.5} fill={s.c} opacity={0.9} />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/** Donut with a legend/value column beside it. */
export function Donut({
  segments,
  centerValue,
  centerLabel,
}: {
  segments: { label: string; value: number; color: string }[];
  centerValue?: string | number;
  centerLabel?: string;
}) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const R = 42;
  const C = 2 * Math.PI * R;
  const stroke = 16;
  let offset = 0;

  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 110 110" className="h-28 w-28 shrink-0 -rotate-90" role="img">
        <circle cx="55" cy="55" r={R} fill="none" stroke="var(--line)" strokeWidth={stroke} />
        {total > 0 &&
          segments.map((s) => {
            const len = (s.value / total) * C;
            const el = (
              <circle
                key={s.label}
                cx="55"
                cy="55"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="min-w-0">
        {centerValue != null ? (
          <div className="text-2xl font-semibold tabular-nums">{centerValue}</div>
        ) : null}
        {centerLabel ? <div className="text-xs text-muted">{centerLabel}</div> : null}
        <ul className="mt-2 space-y-1">
          {segments.map((s) => (
            <li key={s.label} className="flex items-center gap-2 text-xs">
              <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />
              <span className="text-text">{s.label}</span>
              <span className="ml-auto tabular-nums text-muted">{s.value}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Semicircular gauge for a 0–100 metric (defence effectiveness). The colour
 *  scale red→amber→green is the "scale"; a marker sits at the live value. */
export function Gauge({
  value,
  caption,
}: {
  value: number | null;
  caption?: string;
}) {
  const R = 80;
  const cx = 100;
  const cy = 100;
  const f = value == null ? 0 : Math.max(0, Math.min(100, value)) / 100;
  const len = Math.PI * R;
  const tone =
    value == null
      ? "var(--muted)"
      : value >= 70
        ? "var(--safe)"
        : value >= 40
          ? "var(--warn)"
          : "var(--atk)";
  const rating =
    value == null ? "No data" : value >= 70 ? "Strong" : value >= 40 ? "Fair" : "Weak";
  const path = `M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}`;
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 118" className="w-full max-w-[240px]" role="img">
        <defs>
          <linearGradient id="afa-gauge" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--atk)" />
            <stop offset="52%" stopColor="var(--warn)" />
            <stop offset="100%" stopColor="var(--safe)" />
          </linearGradient>
        </defs>
        {/* full red→amber→green scale, shown faintly (reference look) */}
        <path
          d={path}
          fill="none"
          stroke="url(#afa-gauge)"
          strokeWidth={16}
          strokeLinecap="round"
          opacity={0.26}
        />
        {/* achieved value drawn bold on top */}
        <path
          d={path}
          fill="none"
          stroke="url(#afa-gauge)"
          strokeWidth={16}
          strokeLinecap="round"
          strokeDasharray={`${f * len} ${len}`}
          style={{ transition: "stroke-dasharray .7s var(--ease-out-soft)" }}
        />
        <text
          x={cx}
          y={86}
          textAnchor="middle"
          fill={tone}
          style={{ fontSize: 34, fontWeight: 700 }}
          className="tabular-nums"
        >
          {value == null ? "—" : `${Math.round(value)}%`}
        </text>
        <text
          x={cx}
          y={106}
          textAnchor="middle"
          fill={tone}
          style={{ fontSize: 11, fontWeight: 600, letterSpacing: 1 }}
          className="uppercase"
        >
          {rating}
        </text>
      </svg>
      {caption ? <div className="-mt-1 text-xs text-muted">{caption}</div> : null}
    </div>
  );
}

/** Horizontal bar list for distributions (archetypes, weaknesses, …). */
export function BarList({
  items,
  color = "var(--def)",
}: {
  items: { label: string; value: number }[];
  color?: string;
}) {
  if (items.length === 0) return <p className="text-sm text-muted">No data yet.</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label} className="grid grid-cols-[120px_1fr_auto] items-center gap-3">
          <span className="truncate text-sm text-text" title={it.label}>
            {it.label}
          </span>
          <span className="h-2 rounded-full bg-white/5">
            <span
              className="block h-2 rounded-full"
              style={{ width: `${(it.value / max) * 100}%`, background: color }}
            />
          </span>
          <span className="tabular-nums text-xs text-muted">{it.value}</span>
        </li>
      ))}
    </ul>
  );
}
