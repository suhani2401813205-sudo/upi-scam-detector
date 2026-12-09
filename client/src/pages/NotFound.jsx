// client/src/pages/NotFound.jsx
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="font-heading text-7xl font-bold text-primary">404</p>
      <h1 className="mt-4 font-heading text-2xl font-bold">Page not found</h1>
      <p className="mt-2 text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <Link to="/" className="mt-6 inline-block bg-primary hover:bg-primary-dark text-white font-medium px-6 py-2.5 rounded-lg">
        Back to Home
      </Link>
    </div>
  );
}
