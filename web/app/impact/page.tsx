import WideFeature from "@/components/WideFeature";

const STATS = [
  { v: "9 days", l: "median early-warning before a real campaign" },
  { v: "6", l: "fraud archetypes modelled end-to-end" },
  { v: "2", l: "shields generated per proven attack" },
  { v: "100%", l: "synthetic data — nothing real is touched" },
];

export default function Page() {
  return (
    <div className="flex flex-col gap-7">
      <header className="text-center">
        <p className="font-mono text-[11px] tracking-[.2em] text-def uppercase">Impact</p>
        <h1 className="mt-1.5 text-[clamp(26px,3.6vw,40px)] font-extrabold tracking-[-.02em]">
          Protection that scales to every subscriber
        </h1>
        <p className="mx-auto mt-2.5 max-w-[62ch] text-sm text-muted">
          The adversary personalizes each attack to the profile most likely to fall — so the shield fits the person,
          not the average. Here is what that adds up to.
        </p>
      </header>
      <WideFeature />
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATS.map((s) => (
          <li key={s.l} className="glass-2 glossy rounded-[16px] border border-line p-4 text-center">
            <div className="font-mono text-[26px] leading-none font-bold text-safe">{s.v}</div>
            <div className="mx-auto mt-2 max-w-[22ch] text-[11px] leading-snug text-muted">{s.l}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
