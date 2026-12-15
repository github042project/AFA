/** Technical detail for one persisted step: summary, ATT&CK tag, and the
 *  structured evidence the agent recorded for it. */
import type { StepRecord } from "@/lib/engine";
import { KindBadge } from "./primitives";

export function StepDetail({ step }: { step: StepRecord | null }) {
  if (!step) {
    return <p className="text-sm text-muted">Select a step to inspect its technical detail.</p>;
  }
  const entries = Object.entries(step.data ?? {}).filter(
    ([, v]) => v !== null && v !== "" && typeof v !== "object",
  );
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <KindBadge kind={step.kind} />
        <span className="font-mono text-[10px] text-muted">step #{step.seq}</span>
      </div>
      <p className="text-sm text-text">{step.summary}</p>
      {step.attack_label ? (
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wide text-muted">
            MITRE ATT&amp;CK
          </div>
          <div className="mt-1 text-sm text-def">{step.attack_label}</div>
          {step.tactic ? <div className="text-xs text-muted">Tactic: {step.tactic}</div> : null}
        </div>
      ) : null}
      {entries.length > 0 ? (
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wide text-muted">Evidence</div>
          <dl className="mt-1 space-y-1">
            {entries.map(([k, v]) => (
              <div key={k} className="flex gap-2 text-xs">
                <dt className="min-w-[96px] shrink-0 font-mono text-muted">{k}</dt>
                <dd className="min-w-0 break-words text-text">{String(v)}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </div>
  );
}
