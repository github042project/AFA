import ImpactStats from "@/components/soc/ImpactStats";
import WideFeature from "@/components/WideFeature";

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
      <ImpactStats />
    </div>
  );
}
