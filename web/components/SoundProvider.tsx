"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

interface SoundContextValue {
  muted: boolean;
  toggleMuted: () => void;
}

const SoundContext = createContext<SoundContextValue>({ muted: false, toggleMuted: () => {} });
export const useSound = () => useContext(SoundContext);

const INTERACTIVE = "a,button,[role=button],input,select,textarea,summary,label,.cursor-hot";

/**
 * Subtle, synthesized UI sound. No audio files — short Web-Audio blips keep it
 * tiny and dependency-free. A soft tick on pressing anything interactive, an even
 * quieter blip on hovering one. The AudioContext is created lazily on the first
 * pointer gesture (browsers require it), and the user can mute (persisted).
 */
export default function SoundProvider({ children }: { children: ReactNode }) {
  // Read once, lazily. Guarded for SSR; the server renders the default (unmuted)
  // and the first client render reconciles to the saved preference.
  const initialMuted = () => {
    if (typeof window === "undefined") return false;
    try {
      return localStorage.getItem("afa-muted") === "1";
    } catch {
      return false;
    }
  };
  const [muted, setMuted] = useState(initialMuted);
  const mutedRef = useRef(muted);

  const toggleMuted = () =>
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      try {
        localStorage.setItem("afa-muted", next ? "1" : "0");
      } catch {
        /* storage may be unavailable */
      }
      return next;
    });

  useEffect(() => {
    type WithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };
    let ctx: AudioContext | null = null;

    const audio = (): AudioContext | null => {
      if (!ctx) {
        const Ctor = window.AudioContext ?? (window as WithWebkit).webkitAudioContext;
        if (!Ctor) return null;
        try {
          ctx = new Ctor();
        } catch {
          return null;
        }
      }
      if (ctx.state === "suspended") void ctx.resume();
      return ctx;
    };

    const blip = (freq: number, dur: number, vol: number, type: OscillatorType) => {
      if (mutedRef.current) return;
      const ac = audio();
      if (!ac) return;
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.72, t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    };

    const hot = (target: EventTarget | null): Element | null =>
      target instanceof Element ? target.closest(INTERACTIVE) : null;

    const onDown = (e: PointerEvent) => {
      if (hot(e.target)) blip(430, 0.085, 0.06, "triangle");
    };

    let lastEl: Element | null = null;
    let lastHoverAt = 0;
    const onOver = (e: PointerEvent) => {
      const el = hot(e.target);
      if (!el) {
        lastEl = null;
        return;
      }
      if (el === lastEl) return;
      lastEl = el;
      const now = performance.now();
      if (now - lastHoverAt < 45) return;
      lastHoverAt = now;
      blip(900, 0.045, 0.02, "sine");
    };

    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerover", onOver);
      void ctx?.close();
    };
  }, []);

  return <SoundContext.Provider value={{ muted, toggleMuted }}>{children}</SoundContext.Provider>;
}
