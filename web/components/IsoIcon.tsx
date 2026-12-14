import type { IconKind } from "@/lib/data";

const ACCENT: Record<IconKind, string> = {
  arrest: "#ff3b5c",
  sim: "#22d3ee",
  kyc: "#3b82f6",
  upi: "#34d399",
  courier: "#f59e0b",
  loan: "#a855f7",
};

/** Shared isometric pedestal; each kind gets a floating glowing emblem. */
function Pedestal({ accent }: { accent: string }) {
  return (
    <>
      <polygon points="36,26 58,38 36,50 14,38" fill="#1b2740" stroke={accent} strokeWidth="1" />
      <polygon points="14,38 36,50 36,66 14,54" fill="#0f1725" />
      <polygon points="58,38 36,50 36,66 58,54" fill="#0a111c" />
    </>
  );
}

function Emblem({ kind, accent }: { kind: IconKind; accent: string }) {
  const s = { color: accent };
  switch (kind) {
    case "arrest":
      return (
        <g className="emb" style={s}>
          <polygon points="36,4 49,25 23,25" fill="none" stroke={accent} strokeWidth="2.6" strokeLinejoin="round" />
          <rect x="34.5" y="12" width="3" height="6" rx="1.4" fill={accent} />
          <circle cx="36" cy="21.5" r="1.6" fill={accent} />
        </g>
      );
    case "sim":
      return (
        <g className="emb" style={s}>
          <path d="M27 5 h12 l6 6 v15 h-18 z" fill="none" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="30" y="13" width="12" height="9" rx="1.5" fill={accent} opacity=".8" />
        </g>
      );
    case "kyc":
      return (
        <g className="emb" style={s}>
          <rect x="23" y="7" width="26" height="18" rx="2.5" fill="none" stroke={accent} strokeWidth="2.2" />
          <polyline points="23,9 36,19 49,9" fill="none" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      );
    case "upi":
      return (
        <g className="emb" style={s}>
          <circle cx="36" cy="16" r="11.5" fill="none" stroke={accent} strokeWidth="2.2" />
          <text x="36" y="21" textAnchor="middle" fontSize="14" fontFamily="monospace" fontWeight="700" fill={accent}>
            ₹
          </text>
        </g>
      );
    case "courier":
      return (
        <g className="emb" style={s}>
          <polygon points="36,3 49,10 36,17 23,10" fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <polygon points="23,10 36,17 36,28 23,21" fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
          <polygon points="49,10 36,17 36,28 49,21" fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
        </g>
      );
    case "loan":
      return (
        <g className="emb" style={s}>
          <rect x="28" y="4" width="16" height="24" rx="3" fill="none" stroke={accent} strokeWidth="2.2" />
          <text x="36" y="20" textAnchor="middle" fontSize="12" fontFamily="monospace" fontWeight="700" fill={accent}>
            %
          </text>
        </g>
      );
  }
}

export default function IsoIcon({ kind, size = 66 }: { kind: IconKind; size?: number }) {
  const accent = ACCENT[kind];
  return (
    <svg className="iso" viewBox="0 0 72 68" width={size} height={size * 0.94} aria-hidden="true" focusable="false">
      <Pedestal accent={accent} />
      <Emblem kind={kind} accent={accent} />
    </svg>
  );
}
