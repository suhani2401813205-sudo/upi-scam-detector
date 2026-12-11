// client/src/pages/Signup.jsx
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSlowHint } from "../hooks/useSlowHint.js";
import WakeHint from "../components/WakeHint.jsx";

// Password kitna mazboot hai: 0 se 4 tak points
function passwordStrength(pw) {
  if (pw.length < 6) return { score: 0, label: "Too short", color: "bg-risk-scam" };
  let score = 1;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["Too short", "Weak", "Fair", "Good", "Strong"];
  const colors = ["bg-risk-scam", "bg-risk-scam", "bg-risk-warn", "bg-accent", "bg-risk-safe"];
  return { score, label: labels[score], color: colors[score] };
}

export default function Signup() {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const slow = useSlowHint(loading);
  const { token, login } = useAuth();
  const navigate = useNavigate();

  if (token) return <Navigate to="/check" replace />;

  // Ek hi function har input ke liye: name attribute se pata chalta hai kaunsa field badla
  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const strength = passwordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError("Please fill in all fields");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      setError("Please enter a valid email address");
      return;
    }
    if (form.password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }
    if (form.password !== form.confirm) {
      setError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.post("/auth/signup", {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      login(res.data.token, res.data.user); // signup ke baad seedha login
      navigate("/check", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-lg border border-border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary";

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="bg-white border border-border rounded-2xl shadow-sm p-8">
        <h1 className="font-heading text-2xl font-bold">Create your account</h1>
        <p className="mt-1 text-sm text-muted">Join UPI Scam Detector today</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="name" className="block text-sm font-medium mb-1">Name</label>
            <input id="name" name="name" value={form.name} onChange={handleChange} placeholder="Enter your name" autoComplete="name" className={inputClass} />
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">Email address</label>
            <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="you@example.com" autoComplete="email" className={inputClass} />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1">Password</label>
            <input id="password" name="password" type="password" value={form.password} onChange={handleChange} placeholder="Min. 6 characters" autoComplete="new-password" className={inputClass} />
            {form.password && (
              <div className="mt-2">
                {/* 4 chhote dabbe: score jitna, utne rang se bhare */}
                <div className="flex gap-1">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className={`h-1.5 flex-1 rounded-full ${n <= strength.score ? strength.color : "bg-slate-200"}`} />
                  ))}
                </div>
                <p className="mt-1 text-xs text-muted">Password strength: {strength.label}</p>
              </div>
            )}
          </div>
          <div>
            <label htmlFor="confirm" className="block text-sm font-medium mb-1">Confirm password</label>
            <input id="confirm" name="confirm" type="password" value={form.confirm} onChange={handleChange} placeholder="Confirm your password" autoComplete="new-password" className={inputClass} />
          </div>

          {error && (
            <p className="text-sm bg-risk-scam-bg text-risk-scam rounded-lg px-3 py-2" role="alert">{error}</p>
          )}
          <WakeHint show={slow} />

          <button type="submit" disabled={loading} className="w-full bg-primary hover:bg-primary-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg">
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="text-primary font-medium hover:underline">Login</Link>
        </p>
      </div>
    </div>
  );
}
