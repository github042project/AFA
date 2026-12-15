/** Recent simulations table for the SOC dashboard. */
import type { RecentRun } from "@/lib/engine";
import { OutcomeChip, archLabel, duration, relativeTime } from "./primitives";

export function RunsTable({ runs }: { runs: RecentRun[] }) {
  if (runs.length === 0) return <p className="text-sm text-muted">No simulations yet.</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="text-left font-mono text-[10px] uppercase tracking-wider text-muted">
            <th className="pb-2 font-normal">Archetype</th>
            <th className="pb-2 font-normal">Target</th>
            <th className="pb-2 font-normal">Outcome</th>
            <th className="pb-2 text-right font-normal">Steps</th>
            <th className="pb-2 text-right font-normal">Duration</th>
            <th className="pb-2 text-right font-normal">When</th>
          </tr>
        </thead>
        <tbody>
          {runs.map((r) => (
            <tr
              key={r.id}
              className="border-t border-line/60 transition-colors hover:bg-white/[0.04]"
            >
              <td className="py-2 pr-3 text-text">{archLabel(r.archetype)}</td>
              <td className="py-2 pr-3 font-mono text-xs text-muted">{r.profile_id}</td>
              <td className="py-2 pr-3">
                <OutcomeChip outcome={r.outcome} />
              </td>
              <td className="py-2 pr-3 text-right tabular-nums text-muted">{r.step_count}</td>
              <td className="py-2 pr-3 text-right tabular-nums text-muted">{duration(r.duration_ms)}</td>
              <td className="py-2 text-right text-xs text-muted">{relativeTime(r.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
