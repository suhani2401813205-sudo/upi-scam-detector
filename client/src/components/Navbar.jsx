// client/src/components/Navbar.jsx
// Upar wali bar: logo, links, aur login/logout. Mobile pe hamburger menu.
import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { ShieldCheck, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const LINKS = [
  { to: "/", label: "Home" },
  { to: "/check", label: "Check" },
  { to: "/history", label: "History" },
  { to: "/dashboard", label: "Dashboard" },
  { to: "/learn", label: "Learn" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false); // mobile menu khula hai ya nahi
  const { token, user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate("/");
  };

  // Active link ko highlight karne ke liye (NavLink khud batata hai isActive)
  const linkClass = ({ isActive }) =>
    `text-sm font-medium px-1 py-1 border-b-2 transition-colors ${
      isActive
        ? "text-primary border-primary"
        : "text-muted border-transparent hover:text-primary"
    }`;

  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-border">
      <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 font-heading font-bold text-ink">
          <ShieldCheck className="text-primary" size={26} />
          <span>UPI Scam Detector</span>
        </Link>

        {/* Desktop links */}
        <nav className="hidden md:flex items-center gap-6">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === "/"} className={linkClass}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop right side: login ke hisaab se alag */}
        <div className="hidden md:flex items-center gap-3">
          {token ? (
            <>
              <span
                className="h-9 w-9 rounded-full bg-primary text-white flex items-center justify-center font-semibold"
                title={user?.name}
              >
                {initial}
              </span>
              <button
                onClick={handleLogout}
                className="text-sm font-medium text-muted hover:text-risk-scam"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm font-medium px-4 py-2 rounded-lg border border-border hover:border-primary hover:text-primary"
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="text-sm font-medium px-4 py-2 rounded-lg bg-primary text-white hover:bg-primary-dark"
              >
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-slate-100"
          onClick={() => setOpen(!open)}
          aria-label="Toggle menu"
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden border-t border-border bg-white px-4 py-3 flex flex-col gap-3">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === "/"}
              onClick={() => setOpen(false)}
              className="text-sm font-medium text-muted py-1"
            >
              {l.label}
            </NavLink>
          ))}
          {token ? (
            <button onClick={handleLogout} className="text-left text-sm font-medium text-risk-scam py-1">
              Logout
            </button>
          ) : (
            <div className="flex gap-3 pt-1">
              <Link to="/login" onClick={() => setOpen(false)} className="flex-1 text-center text-sm font-medium px-4 py-2 rounded-lg border border-border">
                Login
              </Link>
              <Link to="/signup" onClick={() => setOpen(false)} className="flex-1 text-center text-sm font-medium px-4 py-2 rounded-lg bg-primary text-white">
                Sign Up
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}
