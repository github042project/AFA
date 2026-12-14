"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { useReducedMotion } from "framer-motion";
import { Component, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { CoreFallback } from "./ThreatCoreFallback";

class CoreErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <CoreFallback /> : this.props.children;
  }
}

/* ------------------------------------------------------------------ */
/* Scene                                                               */
/* ------------------------------------------------------------------ */

/** Deterministic PRNG so particle layout is pure and stable across renders. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Core({ animate }: { animate: boolean }) {
  const grp = useRef<THREE.Group>(null);
  const pts = useRef<THREE.Points>(null);

  const edges = useMemo(() => new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1, 1)), []);
  const particles = useMemo(() => {
    const rand = mulberry32(1337);
    const n = 140;
    const arr = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) arr[i] = (rand() - 0.5) * 5;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
    return g;
  }, []);

  useEffect(
    () => () => {
      edges.dispose();
      particles.dispose();
    },
    [edges, particles],
  );

  useFrame((state, delta) => {
    if (!animate) return;
    const d = Math.min(delta, 0.1); // avoid a jump after a long pause
    if (grp.current) {
      grp.current.rotation.y += 0.42 * d;
      grp.current.rotation.x += 0.21 * d;
    }
    if (pts.current) pts.current.rotation.y -= 0.072 * d;
    // parallax camera follows the pointer
    const cam = state.camera;
    cam.position.x += (state.pointer.x * 1.4 - cam.position.x) * 0.05;
    cam.position.y += (state.pointer.y * 1.4 - cam.position.y) * 0.05;
    cam.lookAt(0, 0, 0);
  });

  return (
    <>
      <group ref={grp} rotation={[0.35, 0.5, 0]}>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color="#ff3b5c" transparent opacity={0.9} />
        </lineSegments>
        <mesh>
          <icosahedronGeometry args={[0.6, 0]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.4} />
        </mesh>
        <mesh scale={0.32}>
          <sphereGeometry args={[1, 16, 16]} />
          <meshBasicMaterial color="#22d3ee" transparent opacity={0.85} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
      <points ref={pts} geometry={particles}>
        <pointsMaterial color="#22d3ee" size={0.035} transparent opacity={0.7} />
      </points>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Wrapper: WebGL detection, visibility + reduced-motion gating        */
/* ------------------------------------------------------------------ */

function detectWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") ?? c.getContext("webgl"));
  } catch {
    return false;
  }
}

/**
 * The hero's 3D "threat core". Loaded via next/dynamic with `ssr: false`, so
 * this module (and three.js) only ever runs in the browser.
 */
export default function ThreatCore() {
  const hostRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion() ?? false;
  const [webgl] = useState(detectWebGL);
  const [onScreen, setOnScreen] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [lost, setLost] = useState(false);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0 });
    io.observe(el);
    const onVis = () => setTabVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  if (!webgl || lost) return <CoreFallback />;

  const animate = !reduce && onScreen && tabVisible;

  return (
    <div ref={hostRef} className="absolute inset-0" role="img" aria-label="Animated 3D threat core">
      <CoreErrorBoundary>
        <Canvas
          camera={{ position: [0, 0, 3.2], fov: 50 }}
          gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
          dpr={[1, 1.5]}
          frameloop={animate ? "always" : "demand"}
          fallback={<CoreFallback />}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener("webglcontextlost", () => setLost(true), { once: true });
          }}
          style={{ position: "absolute", inset: 0, borderRadius: 12 }}
        >
          <Core animate={animate} />
        </Canvas>
      </CoreErrorBoundary>
    </div>
  );
}
