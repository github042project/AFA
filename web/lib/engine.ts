/**
 * Typed client for the AFA engine API.
 *
 * Base URL comes from NEXT_PUBLIC_ENGINE_URL (default http://localhost:8000).
 * Every call is defensive: callers get typed results or a thrown Error, and the
 * UI degrades gracefully when the engine is unreachable.
 */

export const ENGINE_URL =
  process.env.NEXT_PUBLIC_ENGINE_URL?.replace(/\/$/, "") ?? "http://localhost:8000";

export type Archetype = "arrest" | "sim" | "kyc" | "upi" | "courier" | "loan";

export interface AttackTag {
  tactic: string;
  tactic_id: string;
  technique: string;
  technique_id: string;
}

export interface CompanyFix {
  title: string;
  attack_techniques: string[];
  signal: string;
  detection_rule: string;
  recommended_control: string;
}

export interface CustomerShield {
  title: string;
  segment: string;
  language: string;
  drill: string;
  teachable_moment: string;
  channel: string;
}

export interface ForkResult {
  company_fix: CompanyFix;
  customer_shield: CustomerShield;
  summary: string;
}

export interface RunCreated {
  run_id: string;
  status: string;
  objective: string;
  archetype: string;
  profile: string;
}

export interface RunReportStep {
  seq: number;
  kind: string;
  summary: string;
  attack: string | null;
}

export interface RunReport {
  run_id: string;
  step_count: number;
  attack_tactics: string[];
  attack_techniques: string[];
  steps: RunReportStep[];
}

export interface RunResult {
  run_id: string;
  status: string;
  success: boolean;
  objective: string;
  archetype: string;
  profile: string;
  fork: ForkResult | null;
  report: RunReport;
}

const TERMINAL_STATUS = new Set(["succeeded", "finished", "halted", "error"]);

export function isTerminal(status: string): boolean {
  return TERMINAL_STATUS.has(status);
}

export async function getRun(runId: string, signal?: AbortSignal): Promise<RunResult> {
  const res = await fetch(`${ENGINE_URL}/runs/${runId}`, { signal });
  return jsonOrThrow<RunResult>(res);
}

export interface Profile {
  customer_id: string;
  display_name: string;
  age_band: string;
  tenure_months: number;
  upi_user: boolean;
  language: string;
  susceptibility: number;
}

export async function getProfiles(signal?: AbortSignal): Promise<Profile[]> {
  const res = await fetch(`${ENGINE_URL}/profiles`, { signal });
  return jsonOrThrow<Profile[]>(res);
}

export interface Defenses {
  /** weakness flag -> enabled (true = the hole is open). */
  weaknesses: Record<string, boolean>;
  /** archetype -> the weakness key its chain exploits. */
  archetype_control: Record<string, string>;
}

export async function getDefenses(signal?: AbortSignal): Promise<Defenses> {
  const res = await fetch(`${ENGINE_URL}/defenses`, { signal });
  return jsonOrThrow<Defenses>(res);
}

export async function setDefense(key: string, enabled: boolean): Promise<Defenses> {
  const res = await fetch(`${ENGINE_URL}/defenses`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, enabled }),
  });
  return jsonOrThrow<Defenses>(res);
}

/* ------------------------------------------------------------------ *
 * SOC dashboard / persisted records (Slice 0+1)
 * ------------------------------------------------------------------ */

export interface DashboardTotals {
  simulations: number;
  successful_attacks: number;
  blocked_attacks: number;
  resisted: number;
  open_vulnerabilities: number;
  open_findings: number;
  critical_findings: number;
  high_findings: number;
  defense_effectiveness: number | null;
}

export interface TrendPoint {
  date: string;
  takeover: number;
  blocked: number;
  resisted: number;
  total: number;
}

export interface ArchetypeCount {
  archetype: string;
  count: number;
}

export interface WeaknessCount {
  weakness_key: string;
  title: string;
  count: number;
}

export interface ArchetypeFailureRate {
  archetype: string;
  runs: number;
  takeovers: number;
  failure_rate: number;
}

export interface RecentRun {
  id: string;
  archetype: string;
  profile_id: string;
  outcome: string;
  status: string;
  success: boolean;
  step_count: number;
  created_at: number;
  duration_ms: number | null;
}

export interface Dashboard {
  totals: DashboardTotals;
  archetype_distribution: ArchetypeCount[];
  most_exploited_weaknesses: WeaknessCount[];
  archetype_failure_rates: ArchetypeFailureRate[];
  trend: TrendPoint[];
  recent_runs: RecentRun[];
  has_data: boolean;
}

export async function getDashboard(signal?: AbortSignal): Promise<Dashboard> {
  const res = await fetch(`${ENGINE_URL}/dashboard`, { signal });
  return jsonOrThrow<Dashboard>(res);
}

export interface RunListItem {
  id: string;
  workspace_id: string;
  objective: string;
  archetype: string;
  profile_id: string;
  status: string;
  outcome: string;
  success: boolean;
  resisted: boolean;
  step_count: number;
  techniques: string[];
  tactics: string[];
  created_at: number;
  completed_at: number | null;
  duration_ms: number | null;
}

export interface RunList {
  items: RunListItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface RunQuery {
  limit?: number;
  offset?: number;
  archetype?: string;
  status?: string;
  outcome?: string;
  q?: string;
  createdAfter?: number;
  createdBefore?: number;
}

export async function getRuns(opts: RunQuery = {}, signal?: AbortSignal): Promise<RunList> {
  const q = new URLSearchParams();
  if (opts.limit != null) q.set("limit", String(opts.limit));
  if (opts.offset != null) q.set("offset", String(opts.offset));
  if (opts.archetype) q.set("archetype", opts.archetype);
  if (opts.status) q.set("status", opts.status);
  if (opts.outcome) q.set("outcome", opts.outcome);
  if (opts.q) q.set("q", opts.q);
  if (opts.createdAfter != null) q.set("created_after", String(opts.createdAfter));
  if (opts.createdBefore != null) q.set("created_before", String(opts.createdBefore));
  const qs = q.toString();
  const res = await fetch(`${ENGINE_URL}/runs${qs ? `?${qs}` : ""}`, { signal });
  return jsonOrThrow<RunList>(res);
}

export interface StepRecord {
  id: number;
  run_id: string;
  seq: number;
  kind: string;
  summary: string;
  attack_label: string | null;
  technique_id: string | null;
  tactic: string | null;
  ts: number;
  data: Record<string, unknown>;
}

export interface RunRecord {
  run: RunListItem;
  steps: StepRecord[];
}

export async function getRunRecord(runId: string, signal?: AbortSignal): Promise<RunRecord> {
  const res = await fetch(`${ENGINE_URL}/runs/${runId}/record`, { signal });
  return jsonOrThrow<RunRecord>(res);
}

export interface Finding {
  id: string;
  workspace_id: string;
  run_id: string;
  archetype: string;
  weakness_key: string;
  title: string;
  severity: "critical" | "high" | "medium" | string;
  status: string;
  technique_ids: string[];
  recommended_fix: string;
  created_at: number;
  last_tested_at: number | null;
}

export async function getFindings(
  opts: { status?: string; severity?: string } = {},
  signal?: AbortSignal,
): Promise<Finding[]> {
  const q = new URLSearchParams();
  if (opts.status) q.set("status", opts.status);
  if (opts.severity) q.set("severity", opts.severity);
  const qs = q.toString();
  const res = await fetch(`${ENGINE_URL}/findings${qs ? `?${qs}` : ""}`, { signal });
  return jsonOrThrow<Finding[]>(res);
}

/** One decoded SSE payload. Shape varies by `kind`; fields below are optional. */
export interface RunEvent {
  kind: string;
  seq?: number;
  summary?: string;
  attack?: AttackTag | null;
  data?: Record<string, unknown>;
  ok?: boolean;
  success?: boolean;
  status?: string;
  fork?: ForkResult;
}

export interface StartRunInput {
  objective: string;
  archetype: Archetype;
  profile?: string | null;
}

async function jsonOrThrow<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = (await res.json()) as { detail?: string };
      if (body?.detail) detail = body.detail;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export async function startRun(input: StartRunInput, signal?: AbortSignal): Promise<RunCreated> {
  const res = await fetch(`${ENGINE_URL}/runs`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ profile: null, ...input }),
    signal,
  });
  return jsonOrThrow<RunCreated>(res);
}

export async function approveRun(
  runId: string,
  decision: "approve" | "reject",
  note?: string,
): Promise<void> {
  const res = await fetch(`${ENGINE_URL}/runs/${runId}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision, note }),
  });
  await jsonOrThrow<{ ok: boolean }>(res);
}

/**
 * Stream a run's kill-chain events. Parses the SSE body manually (over fetch) so
 * every event kind flows through one handler. Resolves when the stream ends;
 * rejects if the connection fails. Abort via `signal`.
 */
export async function streamRun(
  runId: string,
  onEvent: (event: RunEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  const res = await fetch(`${ENGINE_URL}/runs/${runId}/stream`, {
    headers: { Accept: "text/event-stream" },
    signal,
  });
  if (!res.ok || !res.body) {
    throw new Error(`stream failed: ${res.status} ${res.statusText}`);
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    // SSE frames are separated by a blank line; handle both LF and CRLF.
    const blocks = buffer.split(/\r?\n\r?\n/);
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      const data = block
        .split(/\r?\n/)
        .filter((l) => l.startsWith("data:"))
        .map((l) => l.slice(5).trim())
        .join("\n");
      if (!data) continue;
      try {
        onEvent(JSON.parse(data) as RunEvent);
      } catch {
        /* ignore keep-alive / malformed frames */
      }
    }
  }
}
