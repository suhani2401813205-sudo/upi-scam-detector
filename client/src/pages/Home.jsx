// client/src/pages/Home.jsx
// Landing page: hero, kaise kaam karta hai, common scams, features.
import { useEffect } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios.js";
import { ClipboardPaste, ScanSearch, ListChecks, ArrowRight, Languages, Lightbulb, EyeOff } from "lucide-react";
import { SCAM_TYPES } from "../data/scamTypes.js";

const STEPS = [
  { icon: ClipboardPaste, title: "Paste", text: "Paste the SMS, WhatsApp message or link you are unsure about." },
  { icon: ScanSearch, title: "Analyse", text: "Our ML model and scam-pattern rules check it in English, Hinglish, Hindi and Marathi." },
  { icon: ListChecks, title: "Get reasons", text: "See a risk score and exactly why the message looks risky." },
];

const FEATURES = [
  { icon: Languages, title: "Hinglish, Hindi and Marathi", text: "Built for how scams actually arrive in India." },
  { icon: Lightbulb, title: "Explainable results", text: "Every score comes with reasons you can understand." },
  { icon: EyeOff, title: "Privacy-minded", text: "OTPs and long numbers are hidden before your history is saved." },
];

// Home pe in 4 scams ke cards dikhenge (baaki Learn page pe)
const HOME_SCAM_IDS = ["kyc", "lottery", "electricity", "refund-trick"];

export default function Home() {
  // Free hosting pe server 15 min idle ke baad so jaata hai. Home khulte hi chupchap jaga do,
  // taaki jab tak user padhe, server (aur ML service) uth jaayein. Ek session mein sirf ek baar.
  useEffect(() => {
    if (sessionStorage.getItem("warmed")) return;
    sessionStorage.setItem("warmed", "1");
    api.get("/warmup").catch(() => {}); // galti hui toh koi baat nahi, ye sirf ek koshish hai
  }, []);

  const scams = HOME_SCAM_IDS.map((id) => SCAM_TYPES.find((s) => s.id === id)).filter(Boolean);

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
      <section className="mx-auto max-w-6xl px-4 pt-14">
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

      {/* Common scams */}
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-heading text-2xl font-bold">Common scams</h2>
          <Link to="/learn" className="text-sm text-primary font-medium hover:underline">See all</Link>
        </div>
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {scams.map((s) => (
            <Link
              key={s.id}
              to="/check"
              state={{ prefill: s.example }}
              className="bg-white border border-border rounded-xl p-5 shadow-sm hover:border-primary hover:shadow transition"
            >
              <span className="h-10 w-10 rounded-lg bg-indigo-50 text-primary flex items-center justify-center">
                <s.icon size={20} />
              </span>
              <h3 className="mt-3 font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted line-clamp-3">{s.summary}</p>
              <span className="mt-3 inline-flex items-center gap-1 text-sm text-primary font-medium">
                Try it <ArrowRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Features strip */}
      <section className="mx-auto max-w-6xl px-4 pt-14">
        <div className="grid gap-4 md:grid-cols-3 rounded-2xl bg-indigo-50 p-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="flex gap-3">
              <f.icon size={22} className="text-primary shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold">{f.title}</h3>
                <p className="text-sm text-muted">{f.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
