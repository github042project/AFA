"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import TiltCard from "./TiltCard";

export default function DualFork() {
  return (
    <section id="dual-fork" aria-label="Company fix and customer shield" className="scroll-mt-6">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
        style={{ perspective: 1100 }}
      >
        <TiltCard max={10}>
          <article className="glass-2 grid grid-cols-1 items-center gap-4 rounded-[20px] p-[18px] min-[420px]:grid-cols-[1fr_1.1fr]">
            <div
              className="glossy grid h-[150px] place-items-center rounded-[14px] border border-line text-[56px]"
              style={{ background: "radial-gradient(circle at 50% 40%,rgba(34,211,238,.2),rgba(8,12,20,.6))" }}
              aria-hidden="true"
            >
              🛡️
            </div>
            <div>
              <h3 className="mb-2 text-base font-bold">Company fix + customer shield</h3>
              <p className="mb-3 text-[11.5px] text-muted">
                Every proven attack forks instantly: a hardening rule for the enterprise, a personalized inoculation
                drill for the subscriber. One finding, two outputs, zero delay.
              </p>
              <Link href="/archetypes" className="btn-ghost text-[11px]">
                Explore <span aria-hidden="true">›</span>
              </Link>
            </div>
          </article>
        </TiltCard>
      </motion.div>
    </section>
  );
}
