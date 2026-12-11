// client/src/App.jsx
// Saare pages (routes) yahan jude hain.
import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Checker from "./pages/Checker.jsx";
import History from "./pages/History.jsx";
// Dashboard mein charts library (recharts) bhari hai, isliye ise tab hi load karte hain jab page khule (lazy loading)
const Dashboard = lazy(() => import("./pages/Dashboard.jsx"));
import Learn from "./pages/Learn.jsx";
import NotFound from "./pages/NotFound.jsx";

export default function App() {
  return (
    <Routes>
      {/* Layout = Navbar + Footer ka frame. Neeche ke saare pages uske andar dikhenge */}
      <Route element={<Layout />}>
        {/* Public pages: login ke bina bhi khulte hain */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/learn" element={<Learn />} />

        {/* Protected pages: login zaroori */}
        <Route path="/check" element={<ProtectedRoute><Checker /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><History /></ProtectedRoute>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Suspense fallback={<p className="py-20 text-center text-muted">Loading dashboard...</p>}>
                <Dashboard />
              </Suspense>
            </ProtectedRoute>
          }
        />

        {/* Baaki sab URL = 404 */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
