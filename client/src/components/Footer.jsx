// client/src/components/Footer.jsx
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-navy text-slate-300 mt-16">
      <div className="mx-auto max-w-6xl px-4 py-10 grid gap-8 md:grid-cols-3">
        <div>
          <div className="flex items-center gap-2 font-heading font-bold text-white">
            <ShieldCheck className="text-accent" size={24} />
            UPI Scam Detector
          </div>
          <p className="mt-3 text-sm text-slate-400">
            Detect. Understand. Stay Safe. An explainable tool that helps you spot UPI and digital payment scams in India.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-white mb-3">Quick Links</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-white">Home</Link></li>
            <li><Link to="/check" className="hover:text-white">Check a message</Link></li>
            <li><Link to="/history" className="hover:text-white">History</Link></li>
            <li><Link to="/learn" className="hover:text-white">Learn</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-white mb-3">Disclaimer</h3>
          <p className="text-sm text-slate-400">
            Assistive tool, not a guarantee. Always verify with your bank&apos;s official app or helpline before acting on a message.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-slate-500">
        Built for a safer India.
      </div>
    </footer>
  );
}
