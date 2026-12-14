/**
 * Static emblem shown while three.js loads, and in place of the 3D core when
 * WebGL is unavailable, the context is lost, or the scene throws.
 * Kept in its own module so importing it never pulls three.js into a chunk.
 */
export function CoreFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center" role="img" aria-label="Threat core emblem">
      <svg viewBox="0 0 100 100" width="96" height="96" aria-hidden="true">
        <defs>
          <radialGradient id="core-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity=".85" />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="26" fill="url(#core-glow)" />
        <polygon
          points="50,8 86,29 86,71 50,92 14,71 14,29"
          fill="none"
          stroke="#ff3b5c"
          strokeWidth="1.6"
          strokeLinejoin="round"
          opacity=".9"
        />
        <path
          d="M50 8 50 50M86 29 50 50M86 71 50 50M50 92 50 50M14 71 50 50M14 29 50 50M14 29 86 71M86 29 14 71"
          stroke="#ff3b5c"
          strokeWidth="0.9"
          opacity=".55"
        />
        <polygon points="50,36 62,43 62,57 50,64 38,57 38,43" fill="#22d3ee" opacity=".55" />
      </svg>
    </div>
  );
}
