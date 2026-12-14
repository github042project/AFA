"use client";
import { motion } from "framer-motion";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

const STEPS: { icon: string; title: string; body: string; tint: string; glow: string }[] = [
  {
    icon: "🎯",
    title: "1 · It attacks a safe copy",
    body: "Pick a scam — fake digital arrest, SIM-swap, KYC link, UPI refund. An AI adversary runs the whole con against a mock system filled with made-up customers. Nothing real is ever touched.",
    tint: "var(--atk)",
    glow: "rgba(255,59,92,.18)",
  },
  {
    icon: "👁",
    title: "2 · You watch it break in — or get blocked",
    body: "See every move it makes, approve the human-contact gate, then ship the fix and re-run to watch the same attack die. Proof you can see, not a promise.",
    tint: "var(--def)",
    glow: "rgba(34,211,238,.18)",
  },
  {
    icon: "🛡️",
    title: "3 · You get two fixes",
    body: "A detection rule your security team can deploy, and a 'don't fall for this' drill for the exact customer most likely to be targeted. One run, two shields.",
    tint: "var(--safe)",
    glow: "rgba(52,211,153,.18)",
  },
];

const WHY = [
  "Hunt the hole before the criminal does",
  "Every fix proven against the real attack",
  "SOC rule + customer drill in one run",
  "100% synthetic — nothing real is touched",
];

export default function WhatIsThis() {
  return (
    <motion.section
      id="what"
      aria-labelledby="what-title"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, ease: EASE }}
      className="glass-2 mt-[22px] scroll-mt-6 rounded-[22px] p-5 sm:p-7"
    >
      <p className="font-mono text-[11px] tracking-wide text-def uppercase">What is AFA?</p>
      <h2 id="what-title" className="mt-1.5 mb-2.5 max-w-[26ch] text-[22px] leading-tight font-bold sm:text-[26px]">
        A safe robot <span className="text-atk">con-artist</span> that attacks a fake copy of you — then hands you
        the <span className="text-safe">fixes</span>.
      </h2>
      <p className="max-w-[72ch] text-sm text-muted">
        Scammers invent new frauds faster than defenders can catch them, so banks and telcos usually learn about an
        attack only after customers have lost money. AFA flips that around: it runs the scam on you first — against a
        mock replica with synthetic data — and gives you the exact defenses <em>before</em> the real attack lands.
      </p>

      <ol className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {STEPS.map((s) => (
          <li
            key={s.title}
            className="glossy flex flex-col gap-2.5 rounded-[16px] border border-line p-4"
            style={{ borderTopColor: s.tint, borderTopWidth: 2 }}
          >
            <div
              className="grid h-11 w-11 place-items-center rounded-xl border border-line text-[22px]"
              style={{ background: `radial-gradient(circle at 50% 40%, ${s.glow}, rgba(8,12,20,.6))` }}
              aria-hidden="true"
            >
              {s.icon}
            </div>
            <h3 className="text-[13.5px] font-bold" style={{ color: s.tint }}>
              {s.title}
            </h3>
            <p className="text-[12px] leading-snug text-muted">{s.body}</p>
          </li>
        ))}
      </ol>

      <ul aria-label="Why it helps" className="mt-5 flex flex-wrap gap-2">
        {WHY.map((w) => (
          <li
            key={w}
            className="rounded-[18px] border border-line px-3 py-[6px] font-mono text-[11px] text-safe"
          >
            {w}
          </li>
        ))}
      </ul>

      <p className="mt-5 text-[12.5px] text-muted">
        <span className="font-semibold text-text">In one line:</span> run the scam on yourself in a safe sandbox, and
        walk away with the fixes — so you&apos;re protected before the real scammer shows up.
      </p>
    </motion.section>
  );
}
