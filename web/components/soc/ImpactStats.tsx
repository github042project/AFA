"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type Dashboard, getDashboard } from "@/lib/engine";

/** Impact figures drawn from REAL run records — no invented business metrics.
 *  Shows "not enough data yet" until drills have populated the dashboard. */
export default function ImpactStats() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "error">("loading");

  useEffect(() => {
    const ac = new AbortController();
    getDashboard(ac.signal)
      .then((d) => {
        setData(d);
        setState("ok");
      })
      .catch((e: unknown) => {
        if ((e as { name?: string })?.name !== "AbortError") setState("error");
      });
    return () => ac.abort();
  }, []);

  const t = data?.totals;
  const hasData = Boolean(data?.has_data);
  const num = (v: number | undefined) =>
    hasData && v != null ? String(v) : state === "loading" ? "…" : "0";
  const eff =
    hasData && t?.defense_effectiveness != null
      ? `${t.defense_effectiveness}%`
      : state === "loading"
        ? "…"
        : "—";

  const tiles = [
    { v: num(t?.simulations), l: "simulations run against the replica" },
    { v: num(t?.successful_attacks), l: "proven attack paths discovered" },
    { v: eff, l: "defence effectiveness — blocked vs. succeeded" },
    { v: "100%", l: "synthetic data — nothing real is touched" },
  ];

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map((s) => (
          <li key={s.l} className="glass-2 glossy rounded-[16px] border border-line p-4 text-center">
            <div className="font-mono text-[26px] leading-none font-bold text-safe">{s.v}</div>
            <div className="mx-auto mt-2 max-w-[22ch] text-[11px] leading-snug text-muted">{s.l}</div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-center text-[11px] text-muted">
        {state === "error"
          ? "Live figures unavailable — engine unreachable."
          : !hasData && state === "ok"
            ? "Not enough simulation data yet — figures update live as drills run."
            : "Figures update live from real simulation records."}{" "}
        <Link href="/app" className="text-def underline-offset-2 hover:underline">
          Open the SOC dashboard →
        </Link>
      </p>
    </div>
  );
}
