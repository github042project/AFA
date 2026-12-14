"use client";
import { useEffect, useRef } from "react";

const GLYPHS = ["🔒", "📱", "💳", "⚠️", "📶", "✉️", "🆔", "🛡️", "₹", "☎️", "🔑", "👤"] as const;
const FOCAL = 340;
const MAX_DPR = 1.5;
const MAX_GLYPH_PX = 110;
const SPRITE_PX = 128;
/** If a frame costs more than this (ms, averaged), shed particles. */
const FRAME_BUDGET_MS = 6;

interface Particle {
  x: number;
  y: number;
  z: number;
  sp: number;
  g: number; // index into sprites
}

/**
 * Draw each glyph once to its own small canvas. Per-frame we then only
 * `drawImage` (cheap) instead of `fillText` with a new font size (very costly
 * for colour emoji, which forces font fallback + rasterisation every call).
 */
function buildSprites(): HTMLCanvasElement[] {
  return GLYPHS.map((glyph) => {
    const c = document.createElement("canvas");
    c.width = c.height = SPRITE_PX;
    const g = c.getContext("2d");
    if (g) {
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = `${Math.round(SPRITE_PX * 0.78)}px serif`;
      g.fillText(glyph, SPRITE_PX / 2, SPRITE_PX / 2 + SPRITE_PX * 0.04);
    }
    return c;
  });
}

/**
 * Fixed, decorative backdrop: three drifting aurora blobs (CSS) plus a 2D
 * canvas "threat fly-through" of glyphs rushing toward the viewer.
 *
 * - Starts once the browser is idle, so it never competes with page load.
 * - Stops while the tab is hidden.
 * - Under `prefers-reduced-motion` a single still frame is drawn instead.
 * - Sheds particles automatically on slow devices.
 */
export default function Background() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sprites = buildSprites();
    let w = 0;
    let h = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    let last = 0;
    let avgCost = 0;
    let started = false;
    let parts: Particle[] = [];

    const make = (fresh: boolean): Particle => ({
      x: (Math.random() - 0.5) * w * 1.6,
      y: (Math.random() - 0.5) * h * 1.6,
      z: fresh ? w + Math.random() * w : Math.random() * w + 60,
      sp: (Math.random() * 2.2 + 1.1) * (w / 720),
      g: Math.floor(Math.random() * sprites.length),
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      w = window.innerWidth;
      h = window.innerHeight;
      cx = w / 2;
      cy = h / 2;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = w < 720 ? 36 : 70;
      parts = Array.from({ length: count }, () => make(false));
    };

    /** `steps` = how many 60fps-frames of movement to apply (0 = still). */
    const render = (steps: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.z -= p.sp * steps;
        if (p.z < 22) Object.assign(p, make(true));
        const k = FOCAL / p.z;
        const sx = cx + p.x * k;
        const sy = cy + p.y * k;
        if (sx < -150 || sx > w + 150 || sy < -150 || sy > h + 150) {
          Object.assign(p, make(true));
          continue;
        }
        const fs = Math.min(k * 22, MAX_GLYPH_PX);
        if (fs < 2) continue;
        let op = Math.min(((w - p.z) / w) * 1.3, 1);
        if (p.z < 70) op *= p.z / 70;
        if (op <= 0) continue;
        ctx.globalAlpha = op * 0.5;
        ctx.drawImage(sprites[p.g], sx - fs / 2, sy - fs / 2, fs, fs);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      const steps = last ? Math.min((now - last) / (1000 / 60), 3) : 1;
      last = now;
      const t0 = performance.now();
      render(steps);
      avgCost = avgCost * 0.9 + (performance.now() - t0) * 0.1;
      if (avgCost > FRAME_BUDGET_MS && parts.length > 12) {
        parts.length = Math.floor(parts.length * 0.75);
        avgCost = 0;
      }
      raf = requestAnimationFrame(loop);
    };

    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      last = 0;
    };

    const sync = () => {
      stop();
      if (motionQuery.matches) {
        render(0); // still frame
      } else if (started && document.visibilityState === "visible") {
        raf = requestAnimationFrame(loop);
      }
    };

    const onResize = () => {
      resize();
      if (motionQuery.matches || !started) render(0);
    };

    resize();
    render(0); // paint a still frame immediately; animate once idle

    const begin = () => {
      started = true;
      sync();
    };
    const idleId =
      "requestIdleCallback" in window ? window.requestIdleCallback(begin, { timeout: 2500 }) : undefined;
    const timeoutId = idleId === undefined ? window.setTimeout(begin, 1200) : undefined;

    window.addEventListener("resize", onResize);
    document.addEventListener("visibilitychange", sync);
    motionQuery.addEventListener("change", sync);
    return () => {
      stop();
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", sync);
      motionQuery.removeEventListener("change", sync);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="blob b1" />
      <div className="blob b2" />
      <div className="blob b3" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
