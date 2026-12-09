// client/src/components/RiskMeter.jsx
// Aadha gol (semicircle) meter jo score ke hisaab se bharta hai.
import { getLevel } from "../utils/levels.js";

const RADIUS = 90;
const LENGTH = Math.PI * RADIUS; // aadhe circle ki lambai
const ARC = "M 10 100 A 90 90 0 0 1 190 100"; // left se right, upar ki taraf curve

export default function RiskMeter({ score, level }) {
  const { color } = getLevel(level);
  const safeScore = Math.min(Math.max(score, 0), 100);
  const filled = (safeScore / 100) * LENGTH; // kitna hissa rang se bharna hai

  return (
    <div className="relative mx-auto w-56" role="img" aria-label={`Risk score ${safeScore} out of 100, ${level}`}>
      <svg viewBox="0 0 200 110" className="w-full">
        {/* Peeche ka grey track */}
        <path d={ARC} fill="none" strokeWidth="14" strokeLinecap="round" style={{ stroke: "var(--color-border)" }} />
        {/* Upar ka rangeen hissa. strokeDasharray = "kitna bhara, kitna khaali" */}
        <path
          d={ARC}
          fill="none"
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${filled} ${LENGTH}`}
          style={{ stroke: color, transition: "stroke-dasharray 0.6s ease" }}
        />
      </svg>
      <div className="absolute inset-x-0 bottom-0 text-center leading-none">
        <div className="font-heading text-4xl font-bold" style={{ color }}>{safeScore}</div>
      </div>
    </div>
  );
}
