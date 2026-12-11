// client/src/components/StatCard.jsx
// Dashboard ka upar wala number card.
export default function StatCard({ label, value, icon: Icon, tone = "bg-indigo-50 text-primary" }) {
  return (
    <div className="bg-white border border-border rounded-xl shadow-sm p-4 flex items-center justify-between">
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 font-heading text-3xl font-bold">{value}</p>
      </div>
      <span className={`h-11 w-11 rounded-full flex items-center justify-center ${tone}`}>
        <Icon size={22} />
      </span>
    </div>
  );
}
