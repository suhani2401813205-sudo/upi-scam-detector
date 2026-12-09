// client/src/utils/levels.js
// Risk level ke hisaab se colors (Tailwind classes poori likhni padti hain, isliye yahan ek jagah).
export const LEVELS = {
  Safe: {
    color: "var(--color-risk-safe)",
    text: "text-risk-safe",
    bg: "bg-risk-safe-bg",
    border: "border-risk-safe",
  },
  Suspicious: {
    color: "var(--color-risk-warn)",
    text: "text-amber-700", // amber ka dark shade, taaki light background pe padha ja sake
    bg: "bg-risk-warn-bg",
    border: "border-risk-warn",
  },
  Scam: {
    color: "var(--color-risk-scam)",
    text: "text-risk-scam",
    bg: "bg-risk-scam-bg",
    border: "border-risk-scam",
  },
};

export const getLevel = (name) => LEVELS[name] || LEVELS.Safe;
