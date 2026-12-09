// client/src/App.jsx
// Saare pages (routes) yahan jude hain.
import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./routes/ProtectedRoute.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Signup from "./pages/Signup.jsx";
import Checker from "./pages/Checker.jsx";
import ComingSoon from "./pages/ComingSoon.jsx";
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
        <Route path="/learn" element={<ComingSoon title="Learn to spot scams" />} />

        {/* Protected pages: login zaroori */}
        <Route path="/check" element={<ProtectedRoute><Checker /></ProtectedRoute>} />
        <Route path="/history" element={<ProtectedRoute><ComingSoon title="Your check history" /></ProtectedRoute>} />
        <Route path="/dashboard" element={<ProtectedRoute><ComingSoon title="Your dashboard" /></ProtectedRoute>} />

        {/* Baaki sab URL = 404 */}
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
