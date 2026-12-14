"use client";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ARCHETYPES } from "@/lib/data";
import IsoIcon from "./IsoIcon";
import TiltCard from "./TiltCard";
import { useRunConsole } from "./run/RunConsoleProvider";

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.2, 0.7, 0.2, 1] } },
};

export default function ArchetypeGrid() {
  const reduce = useReducedMotion();
  const { open } = useRunConsole();

  return (
    <section id="archetypes" aria-label="Active fraud archetypes" className="scroll-mt-6">
      <motion.ul
        className="grid grid-cols-2 gap-3.5 [perspective:1100px] sm:grid-cols-3"
        variants={container}
        initial={reduce ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, amount: 0.2 }}
      >
        {ARCHETYPES.map((a) => (
          <motion.li key={a.kind} variants={item}>
            <TiltCard className="h-full">
              <article className="glass flex h-full flex-col rounded-2xl p-3">
                <div
                  className="glossy lift grid h-[78px] place-items-center rounded-[11px] border border-line"
                  style={{ background: "radial-gradient(circle at 50% 35%,rgba(59,130,246,.22),rgba(8,12,20,.55))" }}
                >
                  <IsoIcon kind={a.kind} />
                </div>
                <h3 className="mt-2.5 mb-1 text-[13px] font-bold">{a.name}</h3>
                <p className="min-h-[30px] text-[10.5px] leading-[1.45] text-muted">{a.desc}</p>
                <div className="mt-auto flex items-center justify-between pt-2">
                  <span className="font-mono text-[11px] text-atk">
                    <span className="sr-only">Volume: </span>
                    {a.metric}
                  </span>
                  <button
                    type="button"
                    aria-label={`Run ${a.name} drill`}
                    onClick={() => open(a.kind)}
                    className="grid h-[26px] w-[26px] place-items-center rounded-[7px] border border-line text-[11px] text-def transition-colors hover:border-def/50 hover:bg-def/10"
                  >
                    <span aria-hidden="true">›</span>
                  </button>
                </div>
              </article>
            </TiltCard>
          </motion.li>
        ))}
      </motion.ul>
    </section>
  );
}
