import ArchetypeGrid from "@/components/ArchetypeGrid";
import FieldResults from "@/components/FieldResults";

export default function Page() {
  return (
    <div className="flex flex-col gap-7">
      <header className="text-center">
        <p className="font-mono text-[11px] tracking-[.2em] text-def uppercase">Live demo</p>
        <h1 className="mt-1.5 text-[clamp(26px,3.6vw,40px)] font-extrabold tracking-[-.02em]">
          Active Fraud Archetypes
        </h1>
        <p className="mx-auto mt-2.5 max-w-[62ch] text-sm text-muted">
          Pick any archetype to launch an autonomous drill against the synthetic replica — watch the kill-chain
          unfold, approve the human gate, then ship the fix and re-run to see the same attack blocked.
        </p>
      </header>
      <ArchetypeGrid />
      <FieldResults />
    </div>
  );
}
