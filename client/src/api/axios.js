// client/src/api/axios.js
// Ek hi jagah axios banao, poore app mein yahi use hoga.
import axios from "axios";

const api = axios.create({
  // .env mein VITE_API_URL de sakte ho (deploy ke time kaam aayega), warna local server
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  // Free hosting pe server jagne mein ~1-2 minute le sakta hai, isliye lamba timeout
  timeout: 100000,
});

// Har request se pehle: token ho toh header mein laga do
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Har response ke baad: 401 aaye (token expire/galat) toh login pe bhejo
api.interceptors.response.use(
  (res) => res,
  (error) => {
    const isAuthCall = error.config?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && !isAuthCall) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.href = "/login?expired=1";
    }
    return Promise.reject(error);
  }
);

// Error se user ko dikhane layak message nikalne ka helper
export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  if (error.response?.data?.error) return error.response.data.error;
  if (error.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
  if (error.code === "ERR_NETWORK") return "Cannot reach the server. Is it running?";
  return fallback;
}

export default api;
