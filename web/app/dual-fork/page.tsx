import DualFork from "@/components/DualFork";

const COMPANY_FIX = [
  "Deploy-ready detection rule",
  "MITRE ATT&CK technique mapping",
  "Exact trigger conditions from the live chain",
  "Correlation window + severity",
];

const CUSTOMER_SHIELD = [
  "Segment-tuned inoculation drill",
  "Right channel — voice, SMS or app",
  "Delivered in the subscriber's language",
  "Plain 'don't fall for this' guidance",
];

function DetailCard({
  icon,
  title,
  lead,
  items,
  tint,
}: {
  icon: string;
  title: string;
  lead: string;
  items: string[];
  tint: string;
}) {
  return (
    <section className="glass-2 rounded-[18px] p-5" style={{ borderTop: `2px solid ${tint}` }}>
      <h2 className="flex items-center gap-2 text-[15px] font-bold" style={{ color: tint }}>
        <span aria-hidden="true">{icon}</span> {title}
      </h2>
      <p className="mt-1 mb-3 text-[12px] text-muted">{lead}</p>
      <ul className="space-y-2">
        {items.map((it) => (
          <li key={it} className="flex items-start gap-2 text-[12.5px] text-text">
            <span className="mt-[2px] shrink-0" style={{ color: tint }} aria-hidden="true">
              ▸
            </span>
            {it}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Page() {
  return (
    <div className="flex flex-col gap-7">
      <header className="text-center">
        <p className="font-mono text-[11px] tracking-[.2em] text-def uppercase">The payoff</p>
        <h1 className="mt-1.5 text-[clamp(26px,3.6vw,40px)] font-extrabold tracking-[-.02em]">One Engine, Two Shields</h1>
        <p className="mx-auto mt-2.5 max-w-[62ch] text-sm text-muted">
          Every proven attack forks instantly into two deliverables — one to harden the enterprise, one to inoculate
          the subscriber. No analyst in the loop, no delay.
        </p>
      </header>
      <DualFork />
      <div className="grid gap-4 sm:grid-cols-2">
        <DetailCard
          icon="🏢"
          title="Company Fix"
          lead="What your security team receives the moment a chain lands."
          items={COMPANY_FIX}
          tint="var(--def)"
        />
        <DetailCard
          icon="🙋"
          title="Customer Shield"
          lead="What the targeted subscriber segment gets, tuned to them."
          items={CUSTOMER_SHIELD}
          tint="var(--safe)"
        />
      </div>
    </div>
  );
}
