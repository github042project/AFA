"use client";
import { motion } from "framer-motion";
import type { ForkResult } from "@/lib/engine";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

export default function ForkReveal({ fork }: { fork: ForkResult }) {
  const { company_fix: fix, customer_shield: shield, summary } = fork;
  return (
    <section aria-label="Dual-fork output" className="mt-4">
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-3 text-center font-mono text-[11px] tracking-[.14em] text-safe uppercase"
      >
        One Engine, Two Shields
      </motion.p>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="mx-auto mb-4 max-w-[46ch] text-center text-xs text-muted"
      >
        {summary}
      </motion.p>

      <div className="grid gap-3 sm:grid-cols-2">
        <motion.article
          initial={{ opacity: 0, x: 0, scale: 0.94 }}
          animate={{ opacity: 1, x: -2, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.5, ease: EASE }}
          className="glass rounded-2xl p-4"
          style={{ boxShadow: "0 0 0 1px rgba(34,211,238,.15)" }}
        >
          <h3 className="mb-1 font-mono text-[10px] tracking-[.14em] text-def uppercase">
            Company fix
          </h3>
          <p className="mb-2 text-sm font-semibold">{fix.title}</p>
          <div className="mb-2 flex flex-wrap gap-1">
            {fix.attack_techniques.map((t) => (
              <span key={t} className="rounded-md border border-line px-1.5 py-0.5 font-mono text-[9px] text-atk">
                {t}
              </span>
            ))}
          </div>
          <p className="font-mono text-[10.5px] leading-relaxed text-muted">{fix.detection_rule}</p>
          <p className="mt-2 text-[10.5px] text-def">↳ {fix.recommended_control}</p>
        </motion.article>

        <motion.article
          initial={{ opacity: 0, x: 0, scale: 0.94 }}
          animate={{ opacity: 1, x: 2, scale: 1 }}
          transition={{ delay: 0.25, duration: 0.5, ease: EASE }}
          className="glass rounded-2xl p-4"
          style={{ boxShadow: "0 0 0 1px rgba(52,211,153,.15)" }}
        >
          <h3 className="mb-1 font-mono text-[10px] tracking-[.14em] text-safe uppercase">
            Customer shield
          </h3>
          <p className="mb-2 text-sm font-semibold">{shield.title}</p>
          <dl className="space-y-1 text-[10.5px] text-muted">
            <div className="flex gap-2">
              <dt className="text-def">Segment</dt>
              <dd>{shield.segment}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-def">Drill</dt>
              <dd>{shield.drill}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-def">Channel</dt>
              <dd>{shield.channel}</dd>
            </div>
          </dl>
          <p className="mt-2 text-[10.5px] text-safe">“{shield.teachable_moment}”</p>
        </motion.article>
      </div>
    </section>
  );
}
