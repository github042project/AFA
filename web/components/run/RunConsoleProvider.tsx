"use client";
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { OBJECTIVES, type IconKind } from "@/lib/data";
import {
  approveRun,
  getDefenses,
  getProfiles,
  getRun,
  isTerminal,
  setDefense,
  startRun,
  streamRun,
  type Defenses,
  type ForkResult,
  type Profile,
  type RunEvent,
  type RunResult,
} from "@/lib/engine";
import RunPanel from "./RunPanel";

export type RunPhase =
  | "idle"
  | "starting"
  | "streaming"
  | "awaiting_approval"
  | "done"
  | "halted"
  | "error";

export interface RunState {
  phase: RunPhase;
  archetype: IconKind | null;
  runId: string | null;
  steps: RunEvent[];
  gatePending: boolean;
  fork: ForkResult | null;
  success: boolean;
  statusText: string;
  error: string | null;
  defenses: Defenses | null;
  profiles: Profile[];
  /** customer_id the active run actually targeted. */
  usedProfileId: string | null;
}

const INITIAL: RunState = {
  phase: "idle",
  archetype: null,
  runId: null,
  steps: [],
  gatePending: false,
  fork: null,
  success: false,
  statusText: "",
  error: null,
  defenses: null,
  profiles: [],
  usedProfileId: null,
};

interface RunConsole {
  state: RunState;
  open: (archetype: IconKind) => void;
  approve: (decision: "approve" | "reject") => void;
  /** Ship the fix for the current archetype (close the hole), then re-run. */
  applyFix: () => void;
  /** Reopen the weakness, then re-run (to compare against the defended run). */
  reopen: () => void;
  /** Re-run the current archetype against a different synthetic target. */
  selectProfile: (customerId: string) => void;
  close: () => void;
}

const Ctx = createContext<RunConsole | null>(null);

export function useRunConsole(): RunConsole {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useRunConsole must be used within RunConsoleProvider");
  return ctx;
}

/** Events that render as a row in the kill-chain feed. */
const ROW_KINDS = new Set(["decision", "prompt", "gate", "action", "observation", "fork", "error"]);

export default function RunConsoleProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<RunState>(INITIAL);
  const abortRef = useRef<AbortController | null>(null);
  const runIdRef = useRef<string | null>(null);
  const profileRef = useRef<string | null>(null); // selected target; null = auto-pick
  const stateRef = useRef<RunState>(state);
  stateRef.current = state;

  const refreshDefenses = useCallback(async () => {
    try {
      const defenses = await getDefenses();
      setState((s) => ({ ...s, defenses }));
    } catch {
      /* posture is best-effort */
    }
  }, []);

  const refreshProfiles = useCallback(async () => {
    if (stateRef.current.profiles.length > 0) return;
    try {
      const profiles = await getProfiles();
      setState((s) => ({ ...s, profiles }));
    } catch {
      /* picker is best-effort */
    }
  }, []);

  const handleEvent = useCallback((ev: RunEvent) => {
    if (!ev.kind) return;
    setState((s) => {
      const next: RunState = { ...s, steps: s.steps };
      if (ROW_KINDS.has(ev.kind)) next.steps = [...s.steps, ev];

      if (ev.kind === "gate") {
        const decision = (ev.data?.decision as string | undefined) ?? "";
        if (decision === "pending") {
          next.gatePending = true;
          next.phase = "awaiting_approval";
        } else {
          next.gatePending = false;
          if (decision === "rejected") next.phase = "halted";
          else if (s.phase === "awaiting_approval") next.phase = "streaming";
        }
      } else if (ev.kind === "fork_result" && ev.fork) {
        next.fork = ev.fork;
      } else if (ev.kind === "complete") {
        next.success = Boolean(ev.success);
        next.statusText = ev.status ?? "";
        next.phase = next.success ? "done" : ev.status === "halted" ? "halted" : "done";
      }
      return next;
    });
  }, []);

  // Fold a fetched final result into the panel (used when the stream can't
  // deliver the ending — e.g. the connection dropped after approval).
  const applyResult = useCallback((result: RunResult) => {
    setState((s) => {
      const steps =
        s.steps.length > 0
          ? s.steps
          : result.report.steps.map<RunEvent>((st) => ({
              kind: st.kind,
              seq: st.seq,
              summary: st.summary,
            }));
      return {
        ...s,
        steps,
        gatePending: false,
        fork: result.fork ?? s.fork,
        success: result.success,
        statusText: result.status,
        phase: result.success ? "done" : result.status === "halted" ? "halted" : "done",
      };
    });
  }, []);

  // Poll for a terminal result when the live stream fails.
  const recover = useCallback(
    async (runId: string, signal: AbortSignal): Promise<boolean> => {
      for (let i = 0; i < 20; i++) {
        if (signal.aborted) return true;
        try {
          const result = await getRun(runId, signal);
          if (isTerminal(result.status)) {
            applyResult(result);
            return true;
          }
        } catch {
          return false; // engine genuinely unreachable
        }
        await new Promise((r) => setTimeout(r, 500));
      }
      return false;
    },
    [applyResult],
  );

  const run = useCallback(
    async (archetype: IconKind) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setState((s) => ({
        ...INITIAL,
        defenses: s.defenses,
        profiles: s.profiles,
        phase: "starting",
        archetype,
      }));
      void refreshDefenses();
      void refreshProfiles();
      try {
        const created = await startRun(
          { objective: OBJECTIVES[archetype], archetype, profile: profileRef.current },
          controller.signal,
        );
        runIdRef.current = created.run_id;
        setState((s) => ({
          ...s,
          runId: created.run_id,
          usedProfileId: created.profile,
          phase: "streaming",
        }));
        await streamRun(created.run_id, handleEvent, controller.signal);
        // Reconcile in case the final events were missed.
        try {
          const result = await getRun(created.run_id, controller.signal);
          if (isTerminal(result.status)) applyResult(result);
        } catch {
          /* best-effort */
        }
        void refreshDefenses();
      } catch (err) {
        if (controller.signal.aborted) return;
        // The stream dropped. The run may still be alive server-side — try to
        // recover its result by polling before showing a hard error.
        const id = runIdRef.current;
        if (id && (await recover(id, controller.signal))) {
          void refreshDefenses();
          return;
        }
        setState((s) => ({
          ...s,
          phase: "error",
          error: err instanceof Error ? err.message : "Could not reach the engine.",
        }));
      }
    },
    [handleEvent, recover, applyResult, refreshDefenses, refreshProfiles],
  );

  const open = useCallback(
    (archetype: IconKind) => {
      void run(archetype);
    },
    [run],
  );

  const approve = useCallback((decision: "approve" | "reject") => {
    const id = runIdRef.current;
    if (!id) return;
    setState((s) => ({ ...s, gatePending: false }));
    approveRun(id, decision).catch((err: unknown) => {
      setState((s) => ({
        ...s,
        error: err instanceof Error ? err.message : "Approval failed.",
      }));
    });
  }, []);

  const hardenRerun = useCallback(
    (enabled: boolean) => {
      const archetype = stateRef.current.archetype;
      if (!archetype) return;
      void (async () => {
        try {
          let defenses = stateRef.current.defenses;
          if (!defenses) defenses = await getDefenses();
          const key = defenses.archetype_control[archetype];
          if (key) await setDefense(key, enabled);
        } catch {
          /* the re-run will surface any engine error */
        }
        void run(archetype);
      })();
    },
    [run],
  );

  const applyFix = useCallback(() => hardenRerun(false), [hardenRerun]);
  const reopen = useCallback(() => hardenRerun(true), [hardenRerun]);

  const selectProfile = useCallback(
    (customerId: string) => {
      const archetype = stateRef.current.archetype;
      if (!archetype) return;
      profileRef.current = customerId;
      void run(archetype);
    },
    [run],
  );

  const close = useCallback(() => {
    abortRef.current?.abort();
    runIdRef.current = null;
    setState(INITIAL);
  }, []);

  return (
    <Ctx.Provider value={{ state, open, approve, applyFix, reopen, selectProfile, close }}>
      {children}
      {state.phase !== "idle" && <RunPanel />}
    </Ctx.Provider>
  );
}
