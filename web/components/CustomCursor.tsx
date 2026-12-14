"use client";
import { useEffect, useRef } from "react";

/**
 * A dynamic two-part cursor: a precise dot that tracks the pointer exactly and a
 * ring that trails it with easing, grows over interactive elements, and snaps in
 * on press. Only mounts on fine pointers (mouse/trackpad); touch keeps the native
 * cursor. Native cursor is hidden via the `has-cursor` class (set from JS, so a
 * no-JS or touch visitor is unaffected).
 */
export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const root = document.documentElement;
    root.classList.add("has-cursor");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const INTERACTIVE = "a,button,[role=button],input,select,textarea,summary,label,.cursor-hot";
    let mx = window.innerWidth / 2;
    let my = window.innerHeight / 2;
    let rx = mx;
    let ry = my;
    let rs = 1;
    let hovering = false;
    let down = false;
    let shown = false;

    const targetScale = () => (down ? 0.68 : hovering ? 2.3 : 1);
    const show = () => {
      if (shown) return;
      shown = true;
      dot.style.opacity = "1";
      ring.style.opacity = "1";
    };
    const hide = () => {
      shown = false;
      dot.style.opacity = "0";
      ring.style.opacity = "0";
    };
    const placeRing = () => {
      ring.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -50%) scale(${rs})`;
    };

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;
      show();
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0) translate(-50%, -50%)`;
      if (reduce) {
        rx = mx;
        ry = my;
        rs = targetScale();
        placeRing();
      }
    };
    const refreshState = () => {
      ring.dataset.hover = hovering ? "1" : "0";
      ring.dataset.down = down ? "1" : "0";
      if (reduce) {
        rs = targetScale();
        placeRing();
      }
    };
    const onOver = (e: PointerEvent) => {
      const t = e.target;
      hovering = t instanceof Element ? !!t.closest(INTERACTIVE) : false;
      refreshState();
    };
    const onDown = () => {
      down = true;
      refreshState();
    };
    const onUp = () => {
      down = false;
      refreshState();
    };

    let raf = 0;
    const loop = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      rs += (targetScale() - rs) * 0.2;
      placeRing();
      raf = requestAnimationFrame(loop);
    };
    if (!reduce) raf = requestAnimationFrame(loop);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("mouseleave", hide);
    window.addEventListener("blur", hide);

    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("mouseleave", hide);
      window.removeEventListener("blur", hide);
    };
  }, []);

  return (
    <>
      <div ref={ringRef} aria-hidden="true" className="afa-cursor-ring" />
      <div ref={dotRef} aria-hidden="true" className="afa-cursor-dot" />
    </>
  );
}
