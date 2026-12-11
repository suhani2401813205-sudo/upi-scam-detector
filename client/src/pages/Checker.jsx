// client/src/pages/Checker.jsx
// Main page: message paste karo -> /api/check -> risk meter, reasons, highlights.
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { ClipboardPaste, Eraser, Search, Copy, Check, ExternalLink, ShieldAlert, Info } from "lucide-react";
import api, { getErrorMessage } from "../api/axios.js";
import RiskMeter from "../components/RiskMeter.jsx";
import ReasonList from "../components/ReasonList.jsx";
import HighlightedText from "../components/HighlightedText.jsx";
import { getLevel } from "../utils/levels.js";
import { useSlowHint } from "../hooks/useSlowHint.js";
import WakeHint from "../components/WakeHint.jsx";

const MAX_CHARS = 1000; // backend ke limit jaisa

// "Try an example" chips
const EXAMPLES = [
  { label: "Fake KYC", text: "Aapka SBI account KYC expire ho gaya hai. Abhi update karein: sbi-kyc-update.in" },
  { label: "Lottery", text: "Congratulations! Aapne 25 lakh ki lottery jeeti hai. Claim karne ke liye Rs 5000 processing fee bhejein." },
  { label: "UPI Refund", text: "Aapka UPI refund Rs 4999 pending hai. Refund pane ke liye apna UPI PIN enter karein." },
  { label: "Genuine OTP", text: "Your OTP is 628391. Never share it with anyone. -Axis Bank" },
];

// Result ke neeche "ab kya karein" tips
function NextSteps({ level }) {
  const risky = level === "Scam" || level === "Suspicious";
  return (
    <div className="rounded-xl bg-indigo-50 border border-indigo-100 p-4">
      <h3 className="font-semibold flex items-center gap-2 text-primary-dark">
        <ShieldAlert size={18} /> What to do next
      </h3>
      {risky ? (
        <ul className="mt-2 space-y-1.5 text-sm list-disc pl-5">
          <li>Don&apos;t click the link or call the number in the message.</li>
          <li>Never share your OTP, UPI PIN or card details with anyone.</li>
          <li>Verify using your bank&apos;s official app or helpline.</li>
          <li>
            If you already paid or shared details, call <b>1930</b> (national cyber crime helpline) right away and inform your bank.
          </li>
        </ul>
      ) : (
        <ul className="mt-2 space-y-1.5 text-sm list-disc pl-5">
          <li>No common scam patterns found, but no tool is perfect.</li>
          <li>If anything feels off, verify with your bank&apos;s official app or helpline.</li>
        </ul>
      )}
      {risky && (
        <a
          href="https://cybercrime.gov.in"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          Report at cybercrime.gov.in <ExternalLink size={14} />
        </a>
      )}
    </div>
  );
}

export default function Checker() {
  // Learn/Home se "Try this example" dabane par message pehle se bhara aata hai
  const location = useLocation();
  const [text, setText] = useState(location.state?.prefill || "");
  const [result, setResult] = useState(null);
  const [analysedText, setAnalysedText] = useState(""); // jis text pe result aaya (highlight ke liye)
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const slow = useSlowHint(loading); // 6 sec se zyada lage toh "server jag raha hai" dikhao

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      setText(clip.slice(0, MAX_CHARS));
    } catch {
      // Browser ne permission nahi di: user Ctrl+V kar sakta hai
      setError("Couldn't read the clipboard. Please paste with Ctrl + V.");
    }
  };

  const handleAnalyse = async () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Please paste a message first");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await api.post("/check", { text: trimmed });
      setResult(res.data);
      setAnalysedText(trimmed);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    const lines = [
      `Risk score: ${result.riskScore}/100 (${result.level})`,
      ...result.reasons.map((r) => `- ${r.text}`),
      "Checked with UPI Scam Detector",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Couldn't copy to the clipboard.");
    }
  };

  const level = result ? getLevel(result.level) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-heading text-2xl md:text-3xl font-bold">Check a message</h1>
      <p className="mt-1 text-muted">Paste a suspicious SMS, WhatsApp message or link and see why it may be a scam.</p>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        {/* ---------- LEFT: input ---------- */}
        <section className="lg:col-span-3 bg-white border border-border rounded-2xl shadow-sm p-5">
          <label htmlFor="message" className="font-semibold">Paste your message, link or UPI ID</label>
          <textarea
            id="message"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={MAX_CHARS}
            rows={8}
            placeholder="e.g. Your KYC will expire today. Click here..."
            className="mt-3 w-full rounded-lg border border-border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary resize-y"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-muted">
            <div className="flex gap-2">
              <button onClick={handlePaste} type="button" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border hover:border-primary hover:text-primary">
                <ClipboardPaste size={14} /> Paste
              </button>
              <button
                onClick={() => { setText(""); setResult(null); setError(""); }}
                type="button"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border hover:border-primary hover:text-primary"
              >
                <Eraser size={14} /> Clear
              </button>
            </div>
            <span>{text.length} / {MAX_CHARS}</span>
          </div>

          {/* Examples */}
          <div className="mt-4">
            <p className="text-sm font-medium">Try an example:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  onClick={() => { setText(ex.text); setError(""); }}
                  className="text-xs px-3 py-1.5 rounded-full bg-indigo-50 text-primary hover:bg-indigo-100"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleAnalyse}
            disabled={loading || !text.trim()}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium py-3 rounded-xl"
          >
            <Search size={18} /> {loading ? "Analysing..." : "Analyse"}
          </button>

          {error && (
            <p className="mt-3 text-sm bg-risk-scam-bg text-risk-scam rounded-lg px-3 py-2" role="alert">{error}</p>
          )}
          <WakeHint show={slow} />

          <p className="mt-4 text-xs bg-risk-warn-bg text-amber-800 rounded-lg px-3 py-2 flex items-start gap-2">
            <Info size={14} className="mt-0.5 shrink-0" />
            Don&apos;t paste OTPs, PINs or card numbers. We hide OTPs and long numbers before saving your history.
          </p>
        </section>

        {/* ---------- RIGHT: result ---------- */}
        <section className="lg:col-span-2 bg-white border border-border rounded-2xl shadow-sm p-5" aria-live="polite">
          {loading && (
            // Loading skeleton: result aane tak dhundhla dabba
            <div className="animate-pulse space-y-4" aria-label="Analysing">
              <div className="h-24 w-48 mx-auto rounded-t-full bg-slate-200" />
              <div className="h-4 w-1/2 mx-auto rounded bg-slate-200" />
              <div className="h-4 rounded bg-slate-200" />
              <div className="h-4 w-5/6 rounded bg-slate-200" />
            </div>
          )}

          {!loading && !result && (
            <div className="text-center text-muted py-12">
              <Search className="mx-auto mb-3 text-slate-300" size={36} />
              <p className="font-medium text-ink">Your result will appear here</p>
              <p className="text-sm mt-1">Paste a message and press Analyse.</p>
            </div>
          )}

          {!loading && result && (
            <div className="space-y-5">
              <div className="text-center">
                <RiskMeter score={result.riskScore} level={result.level} />
                <p className={`mt-1 font-heading text-xl font-bold ${level.text}`}>{result.level}</p>
                <span className="inline-block mt-2 text-xs px-2.5 py-1 rounded-full bg-indigo-50 text-primary font-medium">
                  Language: {result.language}
                </span>
              </div>

              <div>
                <h3 className="font-semibold mb-2">Reasons</h3>
                <ReasonList reasons={result.reasons} />
              </div>

              <div>
                <h3 className="font-semibold mb-2">Your message</h3>
                <div className={`rounded-lg border ${level.border} ${level.bg} p-3`}>
                  <HighlightedText text={analysedText} highlights={result.highlights} />
                </div>
              </div>

              <NextSteps level={result.level} />

              <button
                onClick={handleCopy}
                type="button"
                className="w-full inline-flex items-center justify-center gap-2 border border-border hover:border-primary hover:text-primary py-2 rounded-lg text-sm font-medium"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? "Copied!" : "Copy result"}
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
