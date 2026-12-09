// client/src/pages/Home.jsx
// Landing page: hero + "kaise kaam karta hai". (Common scams cards Day 8 mein jodenge)
import { Link } from "react-router-dom";
import { ClipboardPaste, ScanSearch, ListChecks, ArrowRight } from "lucide-react";

const STEPS = [
  { icon: ClipboardPaste, title: "Paste", text: "Paste the SMS, WhatsApp message or link you are unsure about." },
  { icon: ScanSearch, title: "Analyse", text: "Our ML model and scam-pattern rules check it in English, Hinglish, Hindi and Marathi." },
  { icon: ListChecks, title: "Get reasons", text: "See a risk score and exactly why the message looks risky." },
];

export default function Home() {
  return (
    <>
      {/* Hero */}
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-4 py-16 md:py-24">
          <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight max-w-2xl">
            Is this message a scam?{" "}
            <span className="text-accent">Check in seconds.</span>
          </h1>
          <p className="mt-4 text-slate-300 max-w-xl">
            Paste an SMS, WhatsApp message or link. Get a risk score and the reasons behind it, in English, Hinglish, Hindi and Marathi.
          </p>
          <Link
            to="/check"
            className="mt-8 inline-flex items-center gap-2 bg-primary hover:bg-primary-dark text-white font-medium px-6 py-3 rounded-xl"
          >
            Check a message <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-6xl px-4 py-14">
        <h2 className="font-heading text-2xl font-bold text-center">How it works</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <div key={s.title} className="bg-white border border-border rounded-xl p-6 shadow-sm">
              <div className="h-11 w-11 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
                <s.icon size={22} />
              </div>
              <h3 className="mt-4 font-semibold">{i + 1}. {s.title}</h3>
              <p className="mt-1 text-sm text-muted">{s.text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
