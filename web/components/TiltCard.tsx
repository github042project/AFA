"use client";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { useRef, type PointerEvent, type ReactNode } from "react";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  /** Maximum tilt in degrees. */
  max?: number;
}

const SPRING = { stiffness: 220, damping: 18 } as const;

/**
 * 3D pointer-tilt wrapper. Tilts toward a mouse/pen cursor; ignores touch
 * (so scrolling on phones never fights the card) and stays flat when the user
 * prefers reduced motion.
 */
export default function TiltCard({ children, className = "", max = 16 }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), SPRING);
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), SPRING);

  if (reduce) {
    return <div className={className}>{children}</div>;
  }

  function onMove(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }

  function onLeave() {
    px.set(0);
    py.set(0);
  }

  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d", transformPerspective: 1100 }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
