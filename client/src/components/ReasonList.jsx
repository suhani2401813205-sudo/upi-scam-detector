// client/src/components/ReasonList.jsx
// Reasons ki list: har reason ke saath icon (sirf color pe depend nahi) aur severity chip.
import { TriangleAlert, CircleCheck } from "lucide-react";

const SEVERITY_STYLE = {
  high: "bg-risk-scam-bg text-risk-scam",
  medium: "bg-risk-warn-bg text-amber-700",
  low: "bg-slate-100 text-muted",
};

export default function ReasonList({ reasons = [] }) {
  if (!reasons.length) return null;

  return (
    <ul className="space-y-2">
      {reasons.map((r, i) => (
        <li key={i} className="flex items-start gap-2 text-sm">
          {r.type === "risk" ? (
            <TriangleAlert size={18} className="mt-0.5 shrink-0 text-amber-600" />
          ) : (
            <CircleCheck size={18} className="mt-0.5 shrink-0 text-risk-safe" />
          )}
          <span className="flex-1">{r.text}</span>
          {r.type === "risk" && (
            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${SEVERITY_STYLE[r.severity] || SEVERITY_STYLE.low}`}>
              {r.severity}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
