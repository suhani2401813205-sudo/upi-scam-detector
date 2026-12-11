// client/src/pages/Dashboard.jsx
// Numbers + charts: /api/stats se data aata hai.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ListChecks, ShieldAlert, CircleCheck, Activity } from "lucide-react";
import { PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import api, { getErrorMessage } from "../api/axios.js";
import StatCard from "../components/StatCard.jsx";
import LevelBadge from "../components/LevelBadge.jsx";
import { formatDate, shortDay } from "../utils/format.js";
import { useSlowHint } from "../hooks/useSlowHint.js";
import WakeHint from "../components/WakeHint.jsx";

// Recharts ko hex colors chahiye (CSS variable nahi chalta yahan)
const LEVEL_HEX = { Scam: "#DC2626", Suspicious: "#F59E0B", Safe: "#16A34A" };

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const slow = useSlowHint(loading);

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const res = await api.get("/stats");
        if (!ignore) setStats(res.data);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => { ignore = true; };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="animate-pulse grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Loading dashboard">
          {[1, 2, 3, 4].map((n) => <div key={n} className="h-24 rounded-xl bg-slate-200" />)}
        </div>
        <WakeHint show={slow} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10">
        <p className="text-sm bg-risk-scam-bg text-risk-scam rounded-lg px-3 py-2" role="alert">{error}</p>
      </div>
    );
  }

  // Abhi koi check nahi: empty state
  if (!stats || stats.total === 0) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-20 text-center">
        <h1 className="font-heading text-2xl md:text-3xl font-bold">Your dashboard</h1>
        <p className="mt-3 text-muted">No data yet. Check a message to see your stats here.</p>
        <Link to="/check" className="mt-6 inline-block bg-primary hover:bg-primary-dark text-white font-medium px-6 py-2.5 rounded-lg">
          Check a message
        </Link>
      </div>
    );
  }

  const { counts, total } = stats;
  const pieData = ["Scam", "Suspicious", "Safe"]
    .map((name) => ({ name, value: counts[name] || 0 }))
    .filter((d) => d.value > 0);
  const scamPct = Math.round(((counts.Scam || 0) / total) * 100);
  const weekly = stats.weekly.map((d) => ({ day: shortDay(d.date), count: d.count }));
  const maxReason = stats.topReasons[0]?.count || 1;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-heading text-2xl md:text-3xl font-bold">Your dashboard</h1>
      <p className="mt-1 text-muted">A summary of the messages you have checked.</p>

      {/* 4 stat cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total checks" value={total} icon={ListChecks} />
        <StatCard label="Scams caught" value={counts.Scam || 0} icon={ShieldAlert} tone="bg-risk-scam-bg text-risk-scam" />
        <StatCard label="Safe" value={counts.Safe || 0} icon={CircleCheck} tone="bg-risk-safe-bg text-risk-safe" />
        <StatCard label="Average risk" value={stats.avgRisk} icon={Activity} tone="bg-risk-warn-bg text-amber-700" />
      </div>

      {/* grid-cols-1 + min-w-0: mobile pe charts/lambe text ki wajah se page chaudha na ho */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Donut: risk distribution */}
        <section className="min-w-0 bg-white border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-semibold">Risk distribution</h2>
          <div className="mt-2 flex flex-col sm:flex-row items-center gap-4">
            <div className="relative h-48 w-48 shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none">
                    {pieData.map((d) => <Cell key={d.name} fill={LEVEL_HEX[d.name]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              {/* Donut ke beech ka text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="font-heading text-2xl font-bold">{scamPct}%</span>
                <span className="text-xs text-muted">Scam</span>
              </div>
            </div>
            {/* Legend (color ke saath naam aur number bhi) */}
            <ul className="space-y-2 text-sm">
              {["Scam", "Suspicious", "Safe"].map((name) => (
                <li key={name} className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full" style={{ background: LEVEL_HEX[name] }} />
                  {name}: <b>{counts[name] || 0}</b>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Line: last 7 days */}
        <section className="min-w-0 bg-white border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-semibold">Weekly activity</h2>
          <div className="mt-3 h-52">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={weekly} margin={{ top: 5, right: 10, bottom: 0, left: -15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="count" name="Checks" stroke="#4F46E5" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Top reasons: simple CSS bars */}
        <section className="min-w-0 bg-white border border-border rounded-xl shadow-sm p-5">
          <h2 className="font-semibold">Top red flags</h2>
          {stats.topReasons.length === 0 ? (
            <p className="mt-3 text-sm text-muted">No risky messages yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {stats.topReasons.map((r) => (
                <li key={r.text}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate" title={r.text}>{r.text}</span>
                    <span className="font-medium">{r.count}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100">
                    {/* Width = is reason ka count / sabse bade count ka hissa */}
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${(r.count / maxReason) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Recent checks */}
        <section className="min-w-0 bg-white border border-border rounded-xl shadow-sm p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent checks</h2>
            <Link to="/history" className="text-sm text-primary hover:underline">View all</Link>
          </div>
          <ul className="mt-3 divide-y divide-border">
            {stats.recent.map((c) => (
              <li key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm truncate">{c.snippet}</p>
                  <p className="text-xs text-muted">{formatDate(c.createdAt)}</p>
                </div>
                <LevelBadge level={c.level} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
