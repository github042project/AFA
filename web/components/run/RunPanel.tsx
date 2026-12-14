"use client";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";
import { ARCHETYPES } from "@/lib/data";
import type { RunEvent } from "@/lib/engine";
import ForkReveal from "./ForkReveal";
import { useRunConsole } from "./RunConsoleProvider";

const KIND_COLOR: Record<string, string> = {
  decision: "var(--muted)",
  prompt: "var(--def)",
  gate: "#f5c451",
  action: "var(--def)",
  observation: "var(--safe)",
  fork: "var(--safe)",
  error: "var(--atk)",
};

function StepRow({ ev, index }: { ev: RunEvent; index: number }) {
  const reduce = useReducedMotion();
  const color = KIND_COLOR[ev.kind] ?? "var(--muted)";
  const failed = ev.kind === "observation" && ev.success === false;
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.01, 0.2) }}
      className="flex items-start gap-2 border-b border-line/60 py-1.5 last:border-0"
    >
      <span className="mt-0.5 font-mono text-[9px] tracking-wide uppercase" style={{ color, minWidth: 74 }}>
        {ev.kind}
      </span>
      {ev.attack && (
        <span
          title={`${ev.attack.technique_id} ${ev.attack.technique} — ${ev.attack.tactic}`}
          className="mt-0.5 shrink-0 rounded border border-line px-1 font-mono text-[9px] text-atk"
        >
          {ev.attack.technique_id}
        </span>
      )}
      <span className="text-[11.5px] leading-snug" style={{ color: failed ? "var(--atk)" : "var(--text)" }}>
        {ev.summary}
      </span>
    </motion.li>
  );
}

const STATUS_LABEL: Record<string, string> = {
  starting: "Starting run…",
  streaming: "Running kill-chain…",
  awaiting_approval: "Awaiting human approval",
  done: "Run complete",
  halted: "Halted at the gate",
  error: "Engine unreachable",
};

/** Friendly labels for the replica weakness each archetype exploits. */
const CONTROL_LABEL: Record<string, string> = {
  recharge_otp_bypass_on_retry: "OTP retry bypass",
  sim_swap_weak_identity_check: "Weak SIM-swap identity check",
  kyc_accepts_unverified_link: "Unverified KYC link accepted",
  upi_link_trusts_caller_id: "UPI trusts caller ID",
};

function susceptibilityColor(s: number): string {
  if (s >= 0.7) return "var(--atk)";
  if (s >= 0.4) return "#f5c451";
  return "var(--safe)";
}

export default function RunPanel() {
  const { state, approve, applyFix, reopen, selectProfile, open, close } = useRunConsole();
  const scrollRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  const busy =
    state.phase === "starting" || state.phase === "streaming" || state.phase === "awaiting_approval";

  const archetypeName = ARCHETYPES.find((a) => a.kind === state.archetype)?.name ?? "Run";
  const controlKey =
    state.archetype && state.defenses ? state.defenses.archetype_control[state.archetype] : undefined;
  const controlOn = controlKey && state.defenses ? state.defenses.weaknesses[controlKey] : undefined;
  const controlLabel = controlKey ? (CONTROL_LABEL[controlKey] ?? controlKey) : "";
  const usedProfile = state.profiles.find((p) => p.customer_id === state.usedProfileId);
  const resisted =
    state.phase === "done" &&
    !state.fork &&
    !state.success &&
    state.steps.some((s) => (s.summary ?? "").toLowerCase().includes("resisted"));

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [state.steps.length, state.fork]);

  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  const finished = state.phase === "done" || state.phase === "halted";
  const statusColor =
    state.phase === "error" || state.phase === "halted"
      ? "var(--atk)"
      : state.phase === "done"
        ? "var(--safe)"
        : "var(--def)";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={close}
    >
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="run-panel-title"
        tabIndex={-1}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
        onClick={(e) => e.stopPropagation()}
        className="glass-2 flex max-h-[92dvh] w-full max-w-[640px] flex-col overflow-hidden rounded-t-[22px] outline-none sm:rounded-[22px]"
      >
        {/* header */}
        <div className="flex items-start justify-between gap-3 border-b border-line p-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="pulse-dot h-2 w-2 rounded-full bg-atk" aria-hidden="true" />
              <h2 id="run-panel-title" className="font-mono text-sm font-bold">
                {archetypeName} · drill
              </h2>
            </div>
            <p className="mt-1 truncate text-[11px] text-muted">
              {state.steps[0]?.data && "objective" in state.steps[0].data
                ? String(state.steps[0].data.objective)
                : "Autonomous adversary run against the synthetic replica"}
            </p>
            {controlKey && controlOn !== undefined && (
              <p className="mt-1.5 flex items-center gap-1.5 font-mono text-[10px]">
                <span className="text-muted">Defence · {controlLabel}:</span>
                <span style={{ color: controlOn ? "var(--atk)" : "var(--safe)" }}>
                  {controlOn ? "● OPEN" : "● CLOSED"}
                </span>
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="font-mono text-[10px]" style={{ color: statusColor }}>
              {STATUS_LABEL[state.phase] ?? state.phase}
            </span>
            <button
              type="button"
              onClick={close}
              aria-label="Close run panel"
              className="grid h-7 w-7 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-text"
            >
              <span aria-hidden="true">✕</span>
            </button>
          </div>
        </div>

        {/* target picker */}
        {state.profiles.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto border-b border-line px-4 py-2">
            <span className="shrink-0 font-mono text-[10px] text-muted">Target:</span>
            {state.profiles.map((p) => {
              const active = p.customer_id === state.usedProfileId;
              const pct = Math.round(p.susceptibility * 100);
              return (
                <button
                  key={p.customer_id}
                  type="button"
                  disabled={busy}
                  aria-pressed={active}
                  onClick={() => selectProfile(p.customer_id)}
                  title={`${p.display_name} · ${p.age_band} · tenure ${p.tenure_months}m · UPI ${
                    p.upi_user ? "yes" : "no"
                  } · ${p.language} · susceptibility ${pct}%`}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[10px] transition-colors disabled:opacity-50 ${
                    active ? "border-def/60 bg-def/10 text-text" : "border-line text-muted hover:text-text"
                  }`}
                >
                  <span>{p.age_band}</span>
                  <span style={{ color: susceptibilityColor(p.susceptibility) }}>{pct}%</span>
                </button>
              );
            })}
          </div>
        )}

        {/* body */}
        <div ref={scrollRef} className="min-h-[200px] flex-1 overflow-y-auto p-4">
          {state.phase === "error" ? (
            <div className="grid place-items-center gap-3 py-10 text-center">
              <p className="text-sm text-atk">Couldn’t reach the engine.</p>
              <p className="max-w-[40ch] text-[11px] text-muted">
                {state.error} — start it with{" "}
                <code className="font-mono text-def">docker compose up</code> or run the engine locally,
                then retry.
              </p>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => state.archetype && open(state.archetype)}
              >
                Retry
              </button>
            </div>
          ) : state.phase === "starting" ? (
            <div className="grid place-items-center gap-2 py-10 text-center text-muted">
              <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-def" aria-hidden="true" />
              <p className="text-xs">Contacting the engine…</p>
            </div>
          ) : (
            <>
              <ul aria-live="polite" aria-label="Kill-chain steps">
                <AnimatePresence initial={false}>
                  {state.steps.map((ev, i) => (
                    <StepRow key={ev.seq ?? `s-${i}`} ev={ev} index={i} />
                  ))}
                </AnimatePresence>
              </ul>
              {state.fork && <ForkReveal fork={state.fork} />}

              {/* Harden & re-run: ship the fix, watch the same attack get blocked. */}
              {state.fork && (
                <div className="mt-4 rounded-xl border border-def/30 bg-def/5 p-3 text-center">
                  <p className="mb-2 text-[11px] text-muted">
                    The adversary broke through using{" "}
                    <span className="text-atk">{controlLabel || "a weakness"}</span>. Ship the fix and
                    re-run to see it blocked.
                  </p>
                  <button type="button" className="btn-primary" onClick={applyFix}>
                    Apply this fix &amp; re-run →
                  </button>
                </div>
              )}

              {finished && !state.fork && state.phase === "halted" && (
                <p className="mt-4 text-center text-[11px] text-muted">
                  Run halted by the human gate — no fork emitted.
                </p>
              )}

              {resisted && (
                <div className="mt-4 rounded-xl border border-safe/40 bg-safe/5 p-4 text-center">
                  <p className="text-sm font-semibold text-safe">🛡 Target resisted</p>
                  <p className="mx-auto mt-1 mb-3 max-w-[44ch] text-[11px] text-muted">
                    This {usedProfile?.age_band ?? ""} segment
                    {usedProfile ? ` (susceptibility ${Math.round(usedProfile.susceptibility * 100)}%)` : ""}{" "}
                    didn&apos;t fall for the lure — the chain stalled with no credentials. Pick a more
                    susceptible target above to compare.
                  </p>
                </div>
              )}

              {finished && !state.fork && !resisted && state.phase === "done" && (
                <div className="mt-4 rounded-xl border border-safe/40 bg-safe/5 p-4 text-center">
                  <p className="text-sm font-semibold text-safe">✓ Defended</p>
                  <p className="mx-auto mt-1 mb-3 max-w-[42ch] text-[11px] text-muted">
                    The fix you shipped{controlLabel ? ` (${controlLabel})` : ""} blocked this{" "}
                    {archetypeName} attack — no account takeover, no fork.
                  </p>
                  <button type="button" className="btn-ghost" onClick={reopen}>
                    Reopen the weakness &amp; re-run
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* gate footer */}
        <AnimatePresence>
          {state.gatePending && (
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              className="border-t border-line bg-[rgba(245,196,81,.06)] p-4"
            >
              <p className="mb-2 font-mono text-[11px]" style={{ color: "#f5c451" }}>
                ⏸ Human-approval gate — this step would make live contact. Approve to continue.
              </p>
              <div className="flex gap-2">
                <button type="button" className="btn-primary" onClick={() => approve("approve")}>
                  Approve
                </button>
                <button
                  type="button"
                  className="rounded-[9px] border border-line px-[22px] py-3 font-mono text-[13px] text-atk hover:bg-white/5"
                  onClick={() => approve("reject")}
                >
                  Reject
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
