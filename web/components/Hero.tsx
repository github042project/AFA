"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import TiltCard from "./TiltCard";
import { CoreFallback } from "./ThreatCoreFallback";
import { useRunConsole } from "./run/RunConsoleProvider";

// three.js is ~600 KB: keep it out of the server render and the main chunk.
const ThreatCore = dynamic(() => import("./ThreatCore"), { ssr: false, loading: () => <CoreFallback /> });

/**
 * Shows the static emblem first, then fetches and mounts the 3D core once the
 * page has loaded and the main thread is idle, so three.js never competes
 * with first paint or hydration.
 */
function DeferredThreatCore() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let idleId: number | undefined;
    let timeoutId: number | undefined;
    const go = () => setReady(true);
    const schedule = () => {
      if ("requestIdleCallback" in window) idleId = window.requestIdleCallback(go, { timeout: 4000 });
      else timeoutId = (window as Window).setTimeout(go, 1500);
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, []);

  return ready ? <ThreatCore /> : <CoreFallback />;
}

function Stars({ className = "" }: { className?: string }) {
  return (
    <div className={`text-safe ${className}`} role="img" aria-label="Rated 5 out of 5">
      ★★★★★
    </div>
  );
}

function FeaturedCard() {
  const { open } = useRunConsole();
  return (
    <TiltCard className="relative z-10 mt-8 w-full max-w-[320px] feat:absolute feat:top-10 feat:right-10 feat:mt-0 feat:w-[230px]">
      <article
        aria-labelledby="featured-title"
        className="glass rounded-[18px] p-4 shadow-[0_20px_50px_rgba(0,0,0,.4)] backdrop-blur-[14px]"
      >
        <div
          className="glossy relative h-[130px] rounded-xl border border-line"
          style={{ background: "radial-gradient(circle at 50% 40%,rgba(255,59,92,.25),rgba(8,12,20,.6))" }}
        >
          <DeferredThreatCore />
        </div>
        <div className="mt-3 mb-1 font-mono text-[10px] tracking-[.14em] text-atk uppercase">Featured scenario</div>
        <h2 id="featured-title" className="flex items-center justify-between text-[17px] font-bold">
          Digital Arrest <span className="text-muted" aria-hidden="true">›</span>
        </h2>
        <button type="button" className="btn-ghost mt-3" onClick={() => open("arrest")}>
          Run drill
        </button>
      </article>
    </TiltCard>
  );
}

export default function Hero() {
  const { open } = useRunConsole();
  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="relative overflow-hidden rounded-[22px] border border-line px-5 py-8 sm:px-8 sm:py-10 split:px-11 split:py-[46px]"
      style={{
        background: "linear-gradient(145deg,rgba(255,59,92,.08),rgba(8,12,20,.65) 55%,rgba(34,211,238,.08))",
        perspective: 1100,
      }}
    >
      <span className="font-mono text-[11px] tracking-[.2em] text-def uppercase">Agentic Offensive Framework</span>
      <h1
        id="hero-title"
        className="my-4 text-[clamp(40px,5.2vw,68px)] leading-[1.02] font-extrabold tracking-[-.02em]"
      >
        Hunt the
        <br />
        Fraud <span className="text-grad">First.</span>
      </h1>
      <p className="mb-[26px] max-w-[46ch] text-[15px] text-muted">
        An autonomous adversary that attacks a sanctioned replica of the customer journey, finds tomorrow&apos;s scam
        today, and shields every subscriber before it launches.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/archetypes" className="btn-primary">
          Explore
        </Link>
        <button
          type="button"
          onClick={() => open("arrest")}
          className="flex items-center gap-[9px] rounded-[9px] border border-line px-[22px] py-3 font-mono text-[13px] text-text transition-colors hover:bg-white/5"
        >
          <span className="grid h-[30px] w-[30px] place-items-center rounded-full border border-line text-[11px]" aria-hidden="true">
            ▶
          </span>
          Live Demo
        </button>
      </div>

      <FeaturedCard />

      <figure className="glass mt-[30px] max-w-[300px] rounded-[14px] p-4">
        <figcaption className="mb-2 flex items-center gap-2.5">
          <div
            className="h-[34px] w-[34px] shrink-0 rounded-full"
            style={{ background: "linear-gradient(135deg,var(--def),var(--blue))" }}
            aria-hidden="true"
          />
          <div>
            <div className="text-[13px] font-semibold">R. Nair · SOC Lead</div>
            <Stars className="text-[11px]" />
          </div>
        </figcaption>
        <blockquote className="text-xs text-muted">
          &quot;Flagged a courier scam nine days before the real campaign reached our circle. First tool that&apos;s
          actually ahead.&quot;
        </blockquote>
      </figure>
    </section>
  );
}
