/** Kill-chain visuals: a phase rail (high-level node flow) and a selectable
 *  step timeline. Both derive everything from the persisted steps. */
import type { StepRecord } from "@/lib/engine";
import { KindBadge, kindMeta, stepModule } from "./primitives";

const STAGES = [
  { key: "recon", label: "Recon" },
  { key: "social_engineering", label: "Social Eng." },
  { key: "account_takeover", label: "Takeover" },
  { key: "fork", label: "Dual-Fork" },
] as const;

type StageStatus = "done" | "blocked" | "pending";

const STAGE_COLOR: Record<StageStatus, string> = {
  done: "var(--safe)",
  blocked: "var(--atk)",
  pending: "var(--muted)",
};
const STAGE_GLYPH: Record<StageStatus, string> = { done: "✓", blocked: "✕", pending: "·" };

function deriveStages(steps: StepRecord[]): { key: string; label: string; status: StageStatus }[] {
  return STAGES.map((st) => {
    if (st.key === "fork") {
      return { ...st, status: steps.some((s) => s.kind === "fork") ? "done" : "pending" };
    }
    const obs = steps.filter((s) => s.kind === "observation" && stepModule(s.summary) === st.key);
    if (obs.length === 0) return { ...st, status: "pending" as StageStatus };
    const ok = obs.some((s) => s.data?.success === true);
    return { ...st, status: (ok ? "done" : "blocked") as StageStatus };
  });
}

export function KillChainRail({ steps }: { steps: StepRecord[] }) {
  const stages = deriveStages(steps);
  return (
    <div className="flex items-start gap-1 overflow-x-auto pb-1">
      {stages.map((st, i) => (
        <div key={st.key} className="flex items-start gap-1">
          <div className="flex w-[84px] flex-col items-center gap-1.5">
            <span
              className="grid h-10 w-10 place-items-center rounded-full border text-sm"
              style={{ borderColor: STAGE_COLOR[st.status], color: STAGE_COLOR[st.status] }}
            >
              {STAGE_GLYPH[st.status]}
            </span>
            <span className="text-center font-mono text-[10px] uppercase tracking-wide text-muted">
              {st.label}
            </span>
          </div>
          {i < stages.length - 1 ? (
            <span className="mt-5 h-px w-6 shrink-0" style={{ background: "var(--line)" }} />
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function StepTimeline({
  steps,
  selectedSeq,
  onSelect,
}: {
  steps: StepRecord[];
  selectedSeq?: number;
  onSelect?: (s: StepRecord) => void;
}) {
  if (steps.length === 0) return <p className="text-sm text-muted">No steps recorded.</p>;
  return (
    <ol className="space-y-1">
      {steps.map((s) => {
        const m = kindMeta(s.kind);
        const active = s.seq === selectedSeq;
        return (
          <li key={s.id}>
            <button
              type="button"
              onClick={onSelect ? () => onSelect(s) : undefined}
              className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? "border-def/40 bg-def/10"
                  : "border-transparent hover:border-line hover:bg-white/5"
              } ${onSelect ? "" : "cursor-default"}`}
            >
              <span
                className="mt-1.5 inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: m.color }}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <KindBadge kind={s.kind} />
                  {s.technique_id ? (
                    <span className="font-mono text-[10px] text-def">{s.technique_id}</span>
                  ) : null}
                </span>
                <span className="mt-0.5 block truncate text-sm text-text">{s.summary}</span>
              </span>
              <span className="mt-0.5 shrink-0 font-mono text-[10px] text-muted">#{s.seq}</span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
