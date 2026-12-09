// client/src/routes/ProtectedRoute.jsx
// Society ka gate: login hai toh andar jao, nahi toh login page pe bhejo.
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { token } = useAuth();
  const location = useLocation();

  if (!token) {
    // state.from yaad rakhta hai ki user kahan jaana chahta tha, login ke baad wahin bhejenge
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}
