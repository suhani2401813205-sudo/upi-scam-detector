// client/src/pages/Login.jsx
import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import api, { getErrorMessage } from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSlowHint } from "../hooks/useSlowHint.js";
import WakeHint from "../components/WakeHint.jsx";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const slow = useSlowHint(loading); // hook hamesha early return se pehle
  const { token, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Login se pehle user kahan jaana chahta tha (ProtectedRoute ne yaad rakha tha)
  const from = location.state?.from?.pathname || "/check";
  const expired = new URLSearchParams(location.search).get("expired");

  // Pehle se login hai toh login page dikhane ka matlab nahi
  if (token) return <Navigate to="/check" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault(); // page reload hone se roko

    // Basic validation (backend bhi check karta hai)
    if (!email.trim() || !password) {
      setError("Please enter your email and password");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const res = await api.post("/auth/login", { email: email.trim(), password });
      login(res.data.token, res.data.user); // token + user save
      navigate(from, { replace: true });    // jahan jaana tha wahan bhejo
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false); // hamesha chalega
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="bg-white border border-border rounded-2xl shadow-sm p-8">
        <h1 className="font-heading text-2xl font-bold">Welcome back!</h1>
        <p className="mt-1 text-sm text-muted">Login to continue to UPI Scam Detector</p>

        {expired && (
          <p className="mt-4 text-sm bg-risk-warn-bg text-amber-700 rounded-lg px-3 py-2" role="alert">
            Your session expired. Please login again.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="block text-sm font-medium mb-1">Email address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="w-full rounded-lg border border-border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium mb-1">Password</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              className="w-full rounded-lg border border-border px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          {error && (
            <p className="text-sm bg-risk-scam-bg text-risk-scam rounded-lg px-3 py-2" role="alert">{error}</p>
          )}
          <WakeHint show={slow} />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary hover:bg-primary-dark disabled:opacity-60 text-white font-medium py-2.5 rounded-lg"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Don&apos;t have an account?{" "}
          <Link to="/signup" className="text-primary font-medium hover:underline">Sign Up</Link>
        </p>
      </div>
    </div>
  );
}
