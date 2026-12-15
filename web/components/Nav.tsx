"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV_LINKS } from "@/lib/data";
import { useSound } from "./SoundProvider";

const iconBtn =
  "grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-white/5 hover:text-text";

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 9v6h4l5 4V5L8 9z" strokeLinejoin="round" />
      {muted ? (
        <path d="m16 9 5 5m0-5-5 5" strokeLinecap="round" />
      ) : (
        <path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8 8 0 0 1 0 12" strokeLinecap="round" />
      )}
    </svg>
  );
}
function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.3" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.3" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.3" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.3" />
    </svg>
  );
}
function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      {open ? (
        <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
      ) : (
        <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
      )}
    </svg>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { muted, toggleMuted } = useSound();

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className="mb-[22px] border-b border-line px-2.5 pt-1.5 pb-4 split:pb-[22px]">
      <nav aria-label="Primary" className="flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-[9px] font-mono text-[15px] font-bold" aria-label="AFA home">
          <span className="pulse-dot h-[9px] w-[9px] rounded-full bg-atk" aria-hidden="true" />
          <span>
            AFA<span className="font-normal text-muted">.</span>
          </span>
        </Link>

        <ul className="hidden gap-[26px] md:flex">
          {NAV_LINKS.map((l) => {
            const active = isActive(l.href);
            return (
              <li key={l.href}>
                <Link
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative font-mono text-[13px] transition-colors hover:text-text ${
                    active ? "text-text" : "text-muted"
                  }`}
                >
                  {l.label}
                  {active && (
                    <span
                      className="absolute -bottom-[7px] left-0 h-[2px] w-full rounded-full"
                      style={{ background: "linear-gradient(90deg,var(--def),var(--safe))" }}
                      aria-hidden="true"
                    />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-1.5">
          <Link
            href="/app"
            aria-current={isActive("/app") ? "page" : undefined}
            className="inline-flex items-center gap-1.5 rounded-lg border border-def/40 bg-def/10 px-2.5 py-[7px] font-mono text-[12px] font-medium text-def transition-colors hover:bg-def/20 md:px-3 md:text-[13px]"
          >
            <GridIcon />
            SOC Console
          </Link>
          <button
            type="button"
            className={iconBtn}
            aria-label={muted ? "Unmute interface sounds" : "Mute interface sounds"}
            aria-pressed={muted}
            onClick={toggleMuted}
          >
            <SoundIcon muted={muted} />
          </button>
          <button
            type="button"
            className={`${iconBtn} md:hidden`}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            <MenuIcon open={open} />
          </button>
        </div>
      </nav>

      {open && (
        <ul id="mobile-menu" className="mt-3 grid gap-1 md:hidden">
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(l.href) ? "page" : undefined}
                className={`block rounded-lg px-3 py-2.5 font-mono text-[13px] hover:bg-white/5 hover:text-text ${
                  isActive(l.href) ? "bg-white/5 text-text" : "text-muted"
                }`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
