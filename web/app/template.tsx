"use client";
import { motion } from "framer-motion";
import type { ReactNode } from "react";

/** Runs on every route change, so each page "opens" with a soft reveal. */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
      className="w-full"
    >
      {children}
    </motion.div>
  );
}
