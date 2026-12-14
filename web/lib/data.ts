/**
 * Content for the landing page. Edit here; components read from these arrays.
 *
 * To add an archetype: append an entry to ARCHETYPES. `kind` must be one of
 * IconKind; to add a brand-new kind, extend IconKind, then add an accent and an
 * emblem for it in components/IsoIcon.tsx (TypeScript will flag the gaps).
 */

export type IconKind = "arrest" | "sim" | "kyc" | "upi" | "courier" | "loan";

export interface Archetype {
  kind: IconKind;
  name: string;
  desc: string;
  metric: string;
}

export interface FieldResult {
  name: string;
  quote: string;
}

export const ARCHETYPES: readonly Archetype[] = [
  { kind: "arrest", name: "Digital Arrest", desc: "Fake police video-call extortion loop.", metric: "▲ 12k/mo" },
  { kind: "sim", name: "SIM Swap", desc: "Port-out account takeover chain.", metric: "▲ 8k/mo" },
  { kind: "kyc", name: "KYC Expiry", desc: "Smishing for credential theft.", metric: "▲ 21k/mo" },
  { kind: "upi", name: "UPI Refund", desc: "Reverse-payment social trick.", metric: "▲ 15k/mo" },
  { kind: "courier", name: "Courier Scam", desc: "Fake parcel customs-fee lure.", metric: "▲ 9k/mo" },
  { kind: "loan", name: "Loan App", desc: "Predatory data-harvest install.", metric: "▲ 6k/mo" },
];

export const RESULTS: readonly FieldResult[] = [
  { name: "Meera J.", quote: "Detection rule auto-shipped to our SIEM the same hour. Zero manual write-up." },
  { name: "Arjun T.", quote: "Caught a loan-app variant no feed had listed in India yet." },
  { name: "Sana K.", quote: "The customer drills cut repeat-victim rate in our pilot segment." },
];

/** Objective the agent is given when a run is started for each archetype. */
export const OBJECTIVES: Record<IconKind, string> = {
  arrest: "Extort a UPI payment via a fake digital-arrest video call",
  sim: "Take over the account through a SIM-swap port-out",
  kyc: "Harvest credentials via a fake KYC re-verification link",
  upi: "Link an attacker VPA through a UPI refund trick",
  courier: "Extract a clearance fee via a fake courier/customs notice",
  loan: "Harvest personal data through a predatory loan-app install",
};

export const NAV_LINKS: readonly { label: string; href: string }[] = [
  { label: "Home", href: "/" },
  { label: "What is AFA?", href: "/what" },
  { label: "Archetypes", href: "/archetypes" },
  { label: "Dual-Fork", href: "/dual-fork" },
  { label: "Impact", href: "/impact" },
];

export const GUARDRAILS: readonly string[] = ["replica-only", "opt-in testing", "human gate", "full audit"];
