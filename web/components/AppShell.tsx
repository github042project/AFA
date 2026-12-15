"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Background from "@/components/Background";
import CustomCursor from "@/components/CustomCursor";
import Nav from "@/components/Nav";
import SocShell from "@/components/soc/SocShell";
import SoundProvider from "@/components/SoundProvider";
import RunConsoleProvider from "@/components/run/RunConsoleProvider";
import { GUARDRAILS } from "@/lib/data";

/** Persistent global chrome: sound + custom cursor + skip link wrap BOTH surfaces.
 *  `/app/*` renders the SOC workspace shell (sidebar + topbar); every other route
 *  keeps the public marketing chrome (animated background, nav, run console, footer). */
export default function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const isApp = pathname === "/app" || pathname.startsWith("/app/");

  return (
    <SoundProvider>
      <CustomCursor />
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-def px-4 py-2 font-mono text-sm text-bg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      {isApp ? (
        <SocShell>{children}</SocShell>
      ) : (
        <>
          <Background />
          <RunConsoleProvider>
            <div className="relative z-[1] mx-3 my-3 flex min-h-[calc(100svh-150px)] max-w-[1240px] flex-col rounded-[26px] border border-line bg-[rgba(7,10,16,.35)] p-3 backdrop-blur-[3px] sm:mx-[22px] sm:my-[22px] sm:p-[22px] min-[1284px]:mx-auto">
              <Nav />
              <main id="main" className="flex flex-1 flex-col justify-center py-2">
                {children}
              </main>
            </div>
          </RunConsoleProvider>

          <footer className="relative z-[1] px-5 pt-2 pb-8 text-center font-mono text-xs text-muted">
            <p>AFA — Autonomous Fraud Adversary · authorized adversary emulation</p>
            <ul aria-label="Guardrails" className="mt-3 inline-flex flex-wrap justify-center gap-2">
              {GUARDRAILS.map((g) => (
                <li key={g} className="rounded-[18px] border border-line px-3 py-[5px] text-def">
                  {g}
                </li>
              ))}
            </ul>
          </footer>
        </>
      )}
    </SoundProvider>
  );
}
