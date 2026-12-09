// client/src/components/HighlightedText.jsx
// User ke message mein suspicious phrases ko highlight karta hai.

// Regex ke special characters (. * + ? etc.) ko safe banana
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export default function HighlightedText({ text, highlights = [] }) {
  // Chhote/duplicate terms hatao, lambe pehle (taaki lambe phrase pehle match ho)
  const terms = [...new Set(highlights)]
    .filter((h) => h && h.trim().length > 1)
    .sort((a, b) => b.length - a.length);

  if (!terms.length) {
    return <p className="whitespace-pre-wrap break-words text-sm">{text}</p>;
  }

  // split() mein capturing group () ho toh matched hissa bhi array mein aata hai (odd index pe)
  const regex = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(regex);

  return (
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <mark key={i} className="bg-risk-scam-bg text-risk-scam rounded px-0.5 font-medium">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </p>
  );
}
