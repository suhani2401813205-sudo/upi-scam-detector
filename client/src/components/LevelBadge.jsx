// client/src/components/LevelBadge.jsx
// Safe / Suspicious / Scam ka chhota badge. Color ke saath icon + text bhi (sirf color pe depend nahi).
import { ShieldAlert, TriangleAlert, CircleCheck } from "lucide-react";
import { getLevel } from "../utils/levels.js";

const ICONS = { Scam: ShieldAlert, Suspicious: TriangleAlert, Safe: CircleCheck };

export default function LevelBadge({ level, score }) {
  const style = getLevel(level);
  const Icon = ICONS[level] || CircleCheck;
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full ${style.bg} ${style.text}`}>
      <Icon size={13} />
      {level}
      {score !== undefined && <span className="opacity-75">({score})</span>}
    </span>
  );
}
