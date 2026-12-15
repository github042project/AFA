"use client";

/** Outlined world map of the countries each fraud archetype is modelled on,
 *  with the ones active in the last 90 days glowing. A crime selector filters
 *  the map to a single archetype. Honest by design: the engine has NO real
 *  geo-telemetry (every run hits the synthetic replica), so this is a *modelled
 *  footprint* sized by real recent simulation volume — not live victim telemetry.
 *  Country shapes are pre-projected at build time
 *  (scripts/gen-world.mjs → lib/world-paths.json); no runtime map dependency. */
import { useEffect, useMemo, useState } from "react";
import { getRuns } from "@/lib/engine";
import { archLabel } from "./primitives";
import world from "@/lib/world-paths.json";

const WORLD = world as unknown as {
  w: number;
  h: number;
  countries: { id: number | null; d: string }[];
  centroids: Record<string, [number, number]>;
};

// ISO 3166-1 numeric ids of the countries each archetype's scam operates in.
const ARCH_ISO: Record<string, number[]> = {
  arrest: [356], // India
  upi: [356],
  kyc: [356],
  sim: [356, 566, 840, 826], // India, Nigeria, US, UK
  courier: [356, 104, 50], // India, Myanmar, Bangladesh
  loan: [356, 116], // India, Cambodia
};

const NAME: Record<number, string> = {
  356: "India",
  840: "United States",
  826: "United Kingdom",
  566: "Nigeria",
  586: "Pakistan",
  50: "Bangladesh",
  104: "Myanmar",
  116: "Cambodia",
};

export default function ThreatMap() {
  const [byArch, setByArch] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState(false);
  const [sel, setSel] = useState<string>("all");

  useEffect(() => {
    const ac = new AbortController();
    const since = Math.floor(Date.now() / 1000) - 90 * 86400;
    getRuns({ createdAfter: since, limit: 100 }, ac.signal)
      .then((r) => {
        const a: Record<string, number> = {};
        for (const it of r.items) a[it.archetype] = (a[it.archetype] ?? 0) + 1;
        setByArch(a);
      })
      .catch((e: unknown) => {
        if ((e as { name?: string })?.name !== "AbortError") setError(true);
      });
    return () => ac.abort();
  }, []);

  // Archetypes present in the window, most-used first — the selector options.
  const archs = useMemo(
    () => (byArch ? Object.keys(byArch).sort((a, b) => byArch[b] - byArch[a]) : []),
    [byArch],
  );

  // Country hit-counts for the current selection.
  const counts = useMemo(() => {
    if (!byArch) return {} as Record<number, number>;
    const active = sel === "all" ? archs : [sel];
    const c: Record<number, number> = {};
    for (const arch of active) {
      const n = byArch[arch] ?? 0;
      for (const iso of ARCH_ISO[arch] ?? []) c[iso] = (c[iso] ?? 0) + n;
    }
    return c;
  }, [byArch, archs, sel]);

  if (error) return <p className="text-sm text-atk">Engine unreachable — map data unavailable.</p>;
  if (byArch === null) return <div className="h-56 animate-pulse rounded-xl bg-white/5" />;

  const ids = Object.keys(counts)
    .map(Number)
    .filter((id) => counts[id] > 0);
  const ranked = [...ids].sort((a, b) => counts[b] - counts[a]);
  const activeSet = new Set(ids);

  return (
    <div>
      {/* crime selector */}
      <div className="mb-3 flex items-center gap-2">
        <label htmlFor="crime" className="text-xs uppercase tracking-wide text-muted">
          Crime
        </label>
        <select
          id="crime"
          value={sel}
          onChange={(e) => setSel(e.target.value)}
          className="rounded-md border border-line bg-[#0b141b] px-2.5 py-1.5 text-xs text-text outline-none focus:border-def"
        >
          <option value="all">All crimes</option>
          {archs.map((a) => (
            <option key={a} value={a}>
              {archLabel(a)}
            </option>
          ))}
        </select>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-line bg-[#060d13]">
        <svg
          viewBox={`0 0 ${WORLD.w} ${WORLD.h}`}
          className="block w-full"
          role="img"
          aria-label="Targeted countries map"
        >
          <defs>
            <filter id="ctry-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feDropShadow dx="0" dy="0" stdDeviation="3.2" floodColor="#ff6a2a" floodOpacity="0.9" />
            </filter>
          </defs>

          {/* all country outlines */}
          <g>
            {WORLD.countries.map((c, i) => (
              <path
                key={i}
                d={c.d}
                fill="rgba(210,180,120,0.035)"
                stroke="rgba(214,182,120,0.3)"
                strokeWidth={0.5}
                strokeLinejoin="round"
              />
            ))}
          </g>

          {/* glowing targets for the current selection */}
          <g filter="url(#ctry-glow)">
            {WORLD.countries
              .filter((c) => c.id != null && activeSet.has(c.id))
              .map((c) => (
                <path
                  key={`t-${c.id}`}
                  className="threat-country"
                  d={c.d}
                  fill="rgba(234,98,42,0.55)"
                  stroke="rgba(255,150,80,0.95)"
                  strokeWidth={0.9}
                  strokeLinejoin="round"
                />
              ))}
          </g>

          {/* labels */}
          {ranked.map((id) => {
            const p = WORLD.centroids[String(id)];
            if (!p) return null;
            return (
              <g key={`l-${id}`}>
                <circle cx={p[0]} cy={p[1]} r={2.4} fill="#ffd9a0" />
                <text
                  x={p[0]}
                  y={p[1] - 6}
                  textAnchor="middle"
                  fill="#f6e7cf"
                  style={{ fontSize: 11, fontFamily: "var(--mono)", paintOrder: "stroke" }}
                  stroke="#060d13"
                  strokeWidth={3}
                >
                  {NAME[id] ?? id}
                </text>
                <text
                  x={p[0]}
                  y={p[1] + 13}
                  textAnchor="middle"
                  fill="#ffb27a"
                  style={{ fontSize: 10, fontFamily: "var(--mono)", paintOrder: "stroke" }}
                  stroke="#060d13"
                  strokeWidth={3}
                >
                  {counts[id]} sim{counts[id] === 1 ? "" : "s"}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        {sel === "all" ? "Countries" : `${archLabel(sel)} — countries`} where this fraud operates in the
        wild, lit by <span className="text-text">real simulation volume over the last 90 days</span>{" "}
        against the synthetic replica. Not live victim telemetry.
      </p>
    </div>
  );
}
