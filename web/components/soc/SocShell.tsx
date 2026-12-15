"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The SOC workspace chrome: a left icon rail + a sticky top bar. Rendered by
 *  AppShell for any `/app` route; the public marketing chrome is used elsewhere.
 *  Only links to pages that exist today are shown — later slices add more. */

const NAV: { href: string; label: string; icon: () => ReactNode }[] = [
  { href: "/app", label: "Dashboard", icon: GridIcon },
  { href: "/app/attack-paths", label: "Attack Paths", icon: PathIcon },
  { href: "/app/audit", label: "Audit", icon: AuditIcon },
  { href: "/archetypes", label: "Archetypes", icon: TargetIcon },
  { href: "/dual-fork", label: "Dual-Fork", icon: ForkIcon },
  { href: "/impact", label: "Impact", icon: ChartIcon },
];

export default function SocShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  return (
    <div className="soc-surface relative z-[1] flex min-h-svh">
      <aside className="sticky top-0 flex h-svh w-[68px] shrink-0 flex-col items-center gap-1.5 border-r border-line bg-[rgba(7,10,16,.6)] py-4 backdrop-blur-[3px]">
        <Link href="/app" aria-label="AFA SOC home" className="mb-3 grid h-9 w-9 place-items-center">
          <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-atk" />
        </Link>
        {NAV.map((item) => {
          const active =
            pathname === item.href || (item.href !== "/app" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              aria-label={item.label}
              aria-current={active ? "page" : undefined}
              className={`grid h-11 w-11 place-items-center rounded-xl border transition ${
                active
                  ? "border-def/40 bg-def/10 text-def"
                  : "border-transparent text-muted hover:border-line hover:text-text"
              }`}
            >
              <Icon />
            </Link>
          );
        })}
        <Link
          href="/"
          title="Public site"
          aria-label="Back to public site"
          className="mt-auto grid h-11 w-11 place-items-center rounded-xl border border-transparent text-muted transition hover:border-line hover:text-text"
        >
          <ExternalIcon />
        </Link>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-[rgba(5,7,12,.72)] px-5 py-3 backdrop-blur-[6px]">
          <span className="font-mono text-sm font-semibold tracking-tight text-text">
            AFA <span className="text-muted">/ SOC</span>
          </span>
          <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[11px] text-muted">
            Demo Workspace
          </span>
          <Link href="/" className="btn-ghost ml-auto">
            View public site ↗
          </Link>
        </header>
        <main id="main" className="flex-1 p-4 sm:p-5">
          {children}
        </main>
      </div>
    </div>
  );
}

/* ---- inline icons (20px, currentColor) ---- */
function GridIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
function TargetIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
function ForkIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 4v6a4 4 0 0 0 4 4h2a4 4 0 0 1 4 4v2M7 4a2 2 0 1 0 0-.01M17 20a2 2 0 1 0 0 .01M7 4v0"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="7" cy="4" r="2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17" cy="20" r="2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
function PathIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="5" cy="6" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="19" cy="12" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="7" cy="19" r="2.2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M7 6h6a3 3 0 0 1 3 3v1M17 13l-7 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
function AuditIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M9 8h6M9 12h6M9 16h4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
function ExternalIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
