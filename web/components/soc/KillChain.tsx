/** Kill-chain visuals: a phase rail (high-level node flow) and a selectable
 *  step timeline. Both derive everything from the persisted steps. */
import type { StepRecord } from "@/lib/engine";
import { KindBadge, kindMeta, stepModule } from "./primitives";

/* ---- Network-topology kill chain -------------------------------------------
 * The run is laid out as a node-link graph (like a SOC network-topology view):
 * curved bezier "attack path" lines (red) tracing how far the adversary got,
 * a teal branch to the Dual-Fork defence, and muted dashed links where the
 * attack never reached. Every node + edge is derived from the persisted steps. */

type OutcomeKey = "takeover" | "blocked" | "resisted" | "halted" | "error" | string;

const OUTCOME_NODE: Record<string, { label: string; color: string }> = {
  takeover: { label: "Takeover", color: "var(--atk)" },
  blocked: { label: "Blocked", color: "var(--def)" },
  resisted: { label: "Resisted", color: "var(--safe)" },
  halted: { label: "Halted", color: "var(--muted)" },
  error: { label: "Error", color: "var(--warn)" },
};

type TopoNode = {
  key: string;
  label: string;
  x: number;
  y: number;
  color: string;
  reached: boolean; // on the attacker's progression (drives the red line)
  step?: StepRecord;
};

function firstModuleStep(steps: StepRecord[], mod: string): StepRecord | undefined {
  return steps.find((s) => stepModule(s.summary) === mod);
}

function buildNodes(steps: StepRecord[], outcome: OutcomeKey): { nodes: TopoNode[]; edges: [string, string][] } {
  const anyRecon = steps.some((s) => stepModule(s.summary) === "recon");
  const anySocial = steps.some((s) => stepModule(s.summary) === "social_engineering");
  const anyTakeover = steps.some((s) => stepModule(s.summary) === "account_takeover");
  const gateStep = steps.find((s) => s.kind === "gate");
  const forkStep = steps.find((s) => s.kind === "fork");
  const out = OUTCOME_NODE[outcome] ?? { label: outcome, color: "var(--muted)" };

  const nodes: TopoNode[] = [
    { key: "replica", label: "Replica", x: 52, y: 92, color: "var(--muted)", reached: true, step: steps[0] },
    { key: "recon", label: "Recon", x: 158, y: 56, color: anyRecon ? "var(--atk)" : "var(--muted)", reached: anyRecon, step: firstModuleStep(steps, "recon") },
    { key: "social", label: "Social Eng.", x: 266, y: 104, color: anySocial ? "var(--atk)" : "var(--muted)", reached: anySocial, step: firstModuleStep(steps, "social_engineering") },
  ];
  const spine = ["replica", "recon", "social"];
  if (gateStep) {
    nodes.push({ key: "gate", label: "Human gate", x: 376, y: 58, color: "var(--warn)", reached: true, step: gateStep });
    spine.push("gate");
  }
  nodes.push({ key: "takeover", label: "Exploit", x: 480, y: 100, color: anyTakeover ? "var(--atk)" : "var(--muted)", reached: anyTakeover, step: firstModuleStep(steps, "account_takeover") });
  spine.push("takeover");
  nodes.push({ key: "outcome", label: out.label, x: 572, y: 64, color: out.color, reached: outcome === "takeover", step: steps[steps.length - 1] });
  spine.push("outcome");

  const edges: [string, string][] = [];
  for (let i = 0; i < spine.length - 1; i++) edges.push([spine[i], spine[i + 1]]);
  if (forkStep) {
    nodes.push({ key: "fork", label: "Dual-Fork", x: 480, y: 160, color: "var(--def)", reached: false, step: forkStep });
    edges.push(["takeover", "fork"]);
  }
  return { nodes, edges };
}

/** Smooth horizontal S-curve between two node centres. */
function bezier(a: TopoNode, b: TopoNode): string {
  const mx = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${mx} ${a.y}, ${mx} ${b.y}, ${b.x} ${b.y}`;
}

/** Tiny glyph per stage, drawn centred at (0,0) within ~±6px. */
function NodeIcon({ k }: { k: string }) {
  switch (k) {
    case "replica":
      return (
        <>
          <circle r={4.6} />
          <circle r={1.4} fill="currentColor" stroke="none" />
        </>
      );
    case "recon":
      return (
        <>
          <circle cx={-1.4} cy={-1.4} r={3.3} />
          <line x1={1.1} y1={1.1} x2={4.4} y2={4.4} />
        </>
      );
    case "social":
      return (
        <>
          <circle cx={0} cy={-2.2} r={2.3} />
          <path d="M-4 5 a4 3.4 0 0 1 8 0" />
        </>
      );
    case "gate":
      return <path d="M0 -5.4 L4.6 -3 V1 C4.6 4 0 5.6 0 5.6 C0 5.6 -4.6 4 -4.6 1 V-3 Z" />;
    case "takeover":
      return <path d="M1 -5.4 L-3 1 H0 L-1 5.4 L4 -1 H1 Z" fill="currentColor" stroke="none" />;
    case "fork":
      return <path d="M-3 -4.4 V4.4 M-3 0 H3 M3 -3 V3" />;
    default: // outcome flag
      return <path d="M-3 -5.4 V5.4 M-3 -5.4 H4 L2 -2.8 L4 0 H-3" />;
  }
}

export function KillChainTopology({
  steps,
  outcome,
  onSelect,
}: {
  steps: StepRecord[];
  outcome: OutcomeKey;
  onSelect?: (s: StepRecord) => void;
}) {
  const { nodes, edges } = buildNodes(steps, outcome);
  const byKey = new Map(nodes.map((n) => [n.key, n]));

  return (
    <div className="topo">
      <svg
        viewBox="0 0 624 196"
        className="mx-auto w-full max-w-[620px]"
        role="img"
        aria-label="Attack path topology"
      >
        <defs>
          <filter id="topo-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="2" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <pattern id="topo-grid" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="1.2" cy="1.2" r="1.1" fill="rgba(150,175,195,0.06)" />
          </pattern>
        </defs>
        <rect x="0" y="0" width="624" height="196" fill="url(#topo-grid)" />

        {edges.map(([from, to]) => {
          const a = byKey.get(from);
          const b = byKey.get(to);
          if (!a || !b) return null;
          const isFork = to === "fork";
          const onPath = a.reached && b.reached;
          const color = isFork ? "var(--def)" : onPath ? "var(--atk)" : "var(--line)";
          const dashed = !isFork && !onPath;
          return (
            <path
              key={`${from}-${to}`}
              d={bezier(a, b)}
              fill="none"
              stroke={color}
              strokeWidth={onPath || isFork ? 1.9 : 1.1}
              strokeDasharray={dashed ? "3 4" : undefined}
              opacity={dashed ? 0.55 : 0.95}
              filter={onPath || isFork ? "url(#topo-glow)" : undefined}
            />
          );
        })}

        {nodes.map((n) => (
          <g
            key={n.key}
            className={`topo-node${n.step && onSelect ? " topo-click" : ""}`}
            onClick={n.step && onSelect ? () => onSelect(n.step as StepRecord) : undefined}
          >
            <title>
              {n.label}
              {n.reached ? " — reached" : n.key === "fork" ? " — defence" : " — not reached"}
            </title>
            <circle cx={n.x} cy={n.y} r={13} fill={n.color} opacity={0.13} />
            <circle
              cx={n.x}
              cy={n.y}
              r={10.5}
              fill="rgba(7,15,21,0.92)"
              stroke={n.color}
              strokeWidth={1.5}
            />
            <g
              transform={`translate(${n.x} ${n.y})`}
              stroke={n.color}
              fill="none"
              strokeWidth={1.3}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ color: n.color }}
            >
              <NodeIcon k={n.key} />
            </g>
            <text
              x={n.x}
              y={n.y + 25}
              textAnchor="middle"
              fill="var(--muted)"
              style={{ fontSize: 10, fontFamily: "var(--mono)" }}
            >
              {n.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4">
        {[
          { label: "Attack path", color: "var(--atk)" },
          { label: "Dual-Fork defence", color: "var(--def)" },
          { label: "Not reached", color: "var(--muted)" },
        ].map((l) => (
          <span
            key={l.label}
            className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-muted"
          >
            <span className="inline-block h-2 w-2 rounded-sm" style={{ background: l.color }} />
            {l.label}
          </span>
        ))}
      </div>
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
