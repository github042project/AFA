import { RESULTS } from "@/lib/data";

export default function FieldResults() {
  return (
    <section aria-labelledby="results-title">
      <h2 id="results-title" className="my-2 text-center text-base font-bold">
        Field Results
      </h2>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {RESULTS.map((r) => (
          <li key={r.name}>
            <figure className="glass h-full rounded-[14px] p-3.5">
              <figcaption className="mb-2 flex items-center gap-2">
                <div
                  className="h-7 w-7 shrink-0 rounded-full"
                  style={{ background: "linear-gradient(135deg,var(--safe),var(--def))" }}
                  aria-hidden="true"
                />
                <div>
                  <div className="text-[11px] font-semibold">{r.name}</div>
                  <div className="text-[9px] text-safe" role="img" aria-label="Rated 5 out of 5">
                    ★★★★★
                  </div>
                </div>
              </figcaption>
              <blockquote className="text-[10.5px] leading-normal text-muted">{r.quote}</blockquote>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
