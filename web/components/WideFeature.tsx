"use client";
import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

function Counter({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, to, {
      duration: reduce ? 0 : 1.4,
      ease: "easeOut",
      onUpdate: (v) => setVal(v),
    });
    return () => controls.stop();
  }, [inView, to, reduce]);

  return (
    <span ref={ref} aria-hidden="true">
      {Math.floor(val).toLocaleString("en-US")}
    </span>
  );
}

const TARGET = 1_200_000;

export default function WideFeature() {
  return (
    <motion.section
      id="impact"
      aria-labelledby="impact-title"
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
      className="glass-2 grid scroll-mt-6 grid-cols-1 items-center gap-6 rounded-[22px] p-5 sm:grid-cols-[200px_1fr] sm:p-7 feat:grid-cols-[260px_1fr]"
    >
      <div
        className="glossy grid h-[150px] place-items-center rounded-2xl border border-line text-[60px] sm:h-[190px] sm:text-[72px]"
        style={{ background: "radial-gradient(circle at 50% 40%,rgba(52,211,153,.22),rgba(8,12,20,.6))" }}
        aria-hidden="true"
      >
        📱
      </div>
      <div>
        <h2 id="impact-title" className="mb-2.5 text-[22px] font-bold">
          Tuned for every subscriber segment
        </h2>
        <p className="mb-3.5 text-sm text-muted">
          From 55+ first-time UPI users to power users — the adversary personalizes each attack to the profile most
          likely to fall, so the shield fits the person, not the average.
        </p>
        <p className="mb-3.5 font-mono text-xl font-bold text-safe">
          <span className="sr-only">{TARGET.toLocaleString("en-US")} subscribers immunized pre-launch</span>
          <Counter to={TARGET} />{" "}
          <span className="text-xs font-normal text-muted" aria-hidden="true">
            immunized pre-launch
          </span>
        </p>
        <Link href="/archetypes" className="btn-primary">
          See segments
        </Link>
      </div>
    </motion.section>
  );
}
