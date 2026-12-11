// client/src/pages/History.jsx
// User ki past checks: filter (level), search, pagination, delete.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Search, Trash2, Inbox } from "lucide-react";
import api, { getErrorMessage } from "../api/axios.js";
import LevelBadge from "../components/LevelBadge.jsx";
import { formatDate } from "../utils/format.js";
import { useSlowHint } from "../hooks/useSlowHint.js";
import WakeHint from "../components/WakeHint.jsx";

const FILTERS = ["All", "Scam", "Suspicious", "Safe"];
const LIMIT = 10; // ek page pe kitne rows

export default function History() {
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState("All");
  const [searchInput, setSearchInput] = useState(""); // jo user type kar raha hai
  const [search, setSearch] = useState("");           // jo asli search mein jaata hai (debounced)
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [confirmId, setConfirmId] = useState(null);   // kis row ka delete confirm ho raha hai
  const [confirmAll, setConfirmAll] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);      // isse badlo toh data dobara aayega
  const slow = useSlowHint(loading);

  // Debounce: har akshar pe server call nahi, user ruke (400ms) tab search karo
  useEffect(() => {
    const t = setTimeout(() => {
      const next = searchInput.trim();
      // Sirf tab update karo jab search text sach mein badla ho.
      // Warna page load hote hi ye page ko wapas 1 pe kar deta (user ne Next dabaya ho tab bhi).
      if (next !== search) {
        setSearch(next);
        setPage(1);
      }
    }, 400);
    return () => clearTimeout(t); // naya akshar aaya toh purana timer cancel
  }, [searchInput, search]);

  // Data lana: page, filter, search ya reloadKey badle toh
  useEffect(() => {
    let ignore = false; // purani (late aayi) request ka jawab ignore karne ke liye
    async function load() {
      try {
        setLoading(true);
        setError("");
        const params = { page, limit: LIMIT };
        if (level !== "All") params.level = level;
        if (search) params.q = search;
        const res = await api.get("/history", { params });
        if (!ignore) setData(res.data);
      } catch (err) {
        if (!ignore) setError(getErrorMessage(err));
      } finally {
        if (!ignore) setLoading(false);
      }
    }
    load();
    return () => { ignore = true; };
  }, [page, level, search, reloadKey]);

  const changeLevel = (l) => {
    setLevel(l);
    setPage(1); // filter badla toh pehle page se shuru
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/history/${id}`);
      setConfirmId(null);
      // Is page ka akhri row delete hua toh pichhle page pe jao
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleDeleteAll = async () => {
    try {
      await api.delete("/history");
      setConfirmAll(false);
      setPage(1);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const filtering = level !== "All" || search !== "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl md:text-3xl font-bold">Your check history</h1>
          <p className="mt-1 text-muted">View your past scans and their results.</p>
        </div>

        {/* Saari history delete (do-step confirm) */}
        {data.total > 0 && !filtering && (
          confirmAll ? (
            <div className="flex items-center gap-2 text-sm">
              <span className="text-risk-scam font-medium">Delete all {data.total} checks?</span>
              <button onClick={handleDeleteAll} className="px-3 py-1.5 rounded-lg bg-risk-scam text-white">Yes, delete</button>
              <button onClick={() => setConfirmAll(false)} className="px-3 py-1.5 rounded-lg border border-border">Cancel</button>
            </div>
          ) : (
            <button onClick={() => setConfirmAll(true)} className="text-sm text-muted hover:text-risk-scam inline-flex items-center gap-1.5">
              <Trash2 size={15} /> Delete all history
            </button>
          )
        )}
      </div>

      {/* Filters + search */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by result">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => changeLevel(f)}
              aria-pressed={level === f}
              className={`px-4 py-1.5 rounded-full text-sm font-medium border ${
                level === f ? "bg-primary text-white border-primary" : "bg-white text-muted border-border hover:border-primary"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search history..."
            aria-label="Search history"
            className="w-full rounded-lg border border-border pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {error && <p className="mt-4 text-sm bg-risk-scam-bg text-risk-scam rounded-lg px-3 py-2" role="alert">{error}</p>}
      <WakeHint show={slow} />

      {/* List */}
      <div className="mt-4 bg-white border border-border rounded-xl shadow-sm overflow-hidden">
        {loading && (
          <div className="p-5 space-y-3 animate-pulse" aria-label="Loading history">
            {[1, 2, 3].map((n) => <div key={n} className="h-10 rounded bg-slate-200" />)}
          </div>
        )}

        {!loading && data.items.length === 0 && (
          <div className="py-14 text-center text-muted">
            <Inbox className="mx-auto mb-3 text-slate-300" size={36} />
            {filtering ? (
              <p className="font-medium text-ink">No checks match your filters</p>
            ) : (
              <>
                <p className="font-medium text-ink">No checks yet</p>
                <Link to="/check" className="mt-3 inline-block bg-primary hover:bg-primary-dark text-white text-sm font-medium px-5 py-2 rounded-lg">
                  Check your first message
                </Link>
              </>
            )}
          </div>
        )}

        {!loading && data.items.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Message</th>
                  <th className="px-4 py-3 font-medium">Risk</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Date</th>
                  <th className="px-4 py-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((item) => (
                  <tr key={item.id} className="border-t border-border">
                    <td className="px-4 py-3 max-w-xs sm:max-w-md truncate" title={item.snippet}>{item.snippet}</td>
                    <td className="px-4 py-3 whitespace-nowrap"><LevelBadge level={item.level} score={item.riskScore} /></td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted">{formatDate(item.createdAt)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {confirmId === item.id ? (
                        <span className="inline-flex items-center gap-2">
                          <button onClick={() => handleDelete(item.id)} className="px-2.5 py-1 rounded-md bg-risk-scam text-white text-xs">Delete</button>
                          <button onClick={() => setConfirmId(null)} className="px-2.5 py-1 rounded-md border border-border text-xs">Cancel</button>
                        </span>
                      ) : (
                        <button
                          onClick={() => setConfirmId(item.id)}
                          aria-label="Delete this check"
                          className="p-1.5 rounded-md text-slate-400 hover:text-risk-scam hover:bg-risk-scam-bg"
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">{data.total} checks</span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40 hover:border-primary">Previous</button>
            <span className="px-2">Page {page} of {data.totalPages}</span>
            <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg border border-border disabled:opacity-40 hover:border-primary">Next</button>
          </div>
        </div>
      )}
    </div>
  );
}
