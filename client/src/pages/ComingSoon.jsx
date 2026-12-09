// client/src/pages/ComingSoon.jsx
// Jo pages Day 8 mein banenge unke liye temporary page (route pehle se kaam karega).
export default function ComingSoon({ title, day = "Day 8" }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <h1 className="font-heading text-3xl font-bold">{title}</h1>
      <p className="mt-3 text-muted">This page is coming on {day}.</p>
    </div>
  );
}
