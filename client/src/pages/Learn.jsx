// client/src/pages/Learn.jsx
// Scam awareness: common scams ke cards + kahan report karein.
import { Link } from "react-router-dom";
import { TriangleAlert, ArrowRight, Phone, ExternalLink, Landmark } from "lucide-react";
import { SCAM_TYPES } from "../data/scamTypes.js";

export default function Learn() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-heading text-2xl md:text-3xl font-bold">Learn to spot scams</h1>
      <p className="mt-1 text-muted">Know the red flags. Stay safe with UPI.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* Cards */}
        <div className="lg:col-span-2 grid gap-5 sm:grid-cols-2">
          {SCAM_TYPES.map((s) => (
            <article key={s.id} className="bg-white border border-border rounded-xl shadow-sm p-5 flex flex-col">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center shrink-0">
                  <s.icon size={20} />
                </span>
                <h2 className="font-semibold leading-snug">{s.title}</h2>
              </div>
              <p className="mt-3 text-sm text-muted">{s.summary}</p>

              <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-risk-scam flex items-center gap-1">
                <TriangleAlert size={13} /> Red flags
              </p>
              <ul className="mt-1 text-sm list-disc pl-5 space-y-0.5">
                {s.flags.map((f) => <li key={f}>{f}</li>)}
              </ul>

              <p className="mt-3 text-sm bg-risk-safe-bg rounded-lg px-3 py-2"><b>What to do:</b> {s.action}</p>

              {/* Example message ko Checker mein kholo */}
              <Link
                to="/check"
                state={{ prefill: s.example }}
                className="mt-auto pt-4 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
              >
                Try this example in the checker <ArrowRight size={14} />
              </Link>
            </article>
          ))}
        </div>

        {/* Where to report */}
        <aside className="lg:sticky lg:top-24 self-start bg-white border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-heading text-lg font-bold">Where to report?</h2>
          <ul className="mt-4 space-y-4 text-sm">
            <li className="flex gap-3">
              <Phone size={18} className="text-primary shrink-0 mt-0.5" />
              <span><b>Cyber crime helpline: 1930.</b> Call immediately if money was lost, the sooner the better.</span>
            </li>
            <li className="flex gap-3">
              <ExternalLink size={18} className="text-primary shrink-0 mt-0.5" />
              <span>
                Report online at{" "}
                <a href="https://cybercrime.gov.in" target="_blank" rel="noopener noreferrer" className="text-primary font-medium hover:underline">
                  cybercrime.gov.in
                </a>
              </span>
            </li>
            <li className="flex gap-3">
              <Landmark size={18} className="text-primary shrink-0 mt-0.5" />
              <span>Inform your bank straight away so it can try to block the transaction.</span>
            </li>
          </ul>
          <p className="mt-4 text-xs text-muted">
            Numbers and portals can change. Confirm on the official government website.
          </p>
        </aside>
      </div>
    </div>
  );
}
