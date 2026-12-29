import { useAuth } from "../context/AuthContext";
import { Navigate, Link } from "react-router-dom";
import { useState } from "react";

export default function Login() {
  const { user, loading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get("error") === "google" ? "Google sign-in failed. Please try again." : "";
  });
  const [authTab, setAuthTab] = useState("login"); // "login" | "register"

  // Register form state
  const [regData, setRegData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    age: "",
    gender: "Female",
    bloodGroup: "O+",
    medicalHistory: ""
  });

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">Loading...</div>;
  if (user) {
    if (user.role === "admin") return <Navigate to="/admin" replace />;
    if (user.role === "doctor") return <Navigate to="/doctor/dashboard" replace />;
    if (user.role === "staff" || user.role === "manager") return <Navigate to="/staff" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  function handleGoogleLogin() {
    window.location.href = `${import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"}/auth/google`;
  }

  async function handleLoginSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await login(email, password);
    } catch (err) {
      setError(err.response?.data?.message || "Invalid email or password");
    }
  }

  async function handleRegisterSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      // If registration endpoint exists or sign up
      // For now fallback or call api if available, or use login
      setError("Registration is handled via staff/admin or contact clinic.");
    } catch (err) {
      setError("Registration failed.");
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center py-12 px-4 bg-gradient-to-b from-slate-950 via-slate-950 to-blue-950 relative overflow-hidden">
      <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px]"></div>

      <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden relative z-10">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-700 via-blue-600 to-indigo-700 p-8 text-white text-center relative">
          <div className="w-14 h-14 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center mx-auto mb-3 text-2xl border border-white/20 shadow-inner">
            <i className="fa-solid fa-user-injured"></i>
          </div>
          <h2 className="text-2xl font-bold tracking-tight">Patient Portal Access</h2>
          <p className="text-xs text-blue-100 mt-1">Book doctor appointments & manage medical history</p>
        </div>

        {/* Tab Toggle */}
        <div className="flex border-b border-slate-200 bg-slate-50 text-xs font-bold text-slate-600">
          <button
            onClick={() => setAuthTab("login")}
            className={`flex-1 py-3.5 text-center border-b-2 transition ${
              authTab === "login" ? "border-blue-600 text-blue-600 bg-white" : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => setAuthTab("register")}
            className={`flex-1 py-3.5 text-center border-b-2 transition ${
              authTab === "register" ? "border-blue-600 text-blue-600 bg-white" : "border-transparent text-slate-500 hover:text-slate-900"
            }`}
          >
            Browse Doctors
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
            <i className="fa-solid fa-triangle-exclamation mr-1.5"></i> {error}
          </div>
        )}

        {/* Auth Tab: LOGIN */}
        {authTab === "login" ? (
          <div className="p-6 space-y-5">
            {/* Google SSO Button */}
            <button
              onClick={handleGoogleLogin}
              className="w-full flex items-center justify-center gap-3 py-3 px-4 bg-white border border-slate-300 rounded-2xl font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-400 shadow-sm transition text-xs"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>Continue with Google / Gmail</span>
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-3 text-[10px] text-slate-400 uppercase font-bold tracking-widest">Or login with email</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Email Address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs focus:ring-2 focus:ring-blue-500 focus:bg-white focus:outline-none transition"
                />
              </div>
              <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-600/30 transition">
                Sign In to Patient Dashboard
              </button>
            </form>
          </div>
        ) : (
          <div className="p-6 space-y-5 text-center">
            <div className="py-6 space-y-3">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto text-xl border border-blue-100">
                <i className="fa-solid fa-user-doctor"></i>
              </div>
              <h3 className="font-bold text-slate-800 text-base">Looking for a Doctor?</h3>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                You can browse all clinic doctors, specialties, and schedules instantly without signing in.
              </p>
              <Link
                to="/public/doctors/search"
                className="inline-block mt-3 px-6 py-3 bg-blue-600 text-white font-bold text-xs rounded-xl shadow-md hover:bg-blue-700 transition"
              >
                Browse Doctors Now <i className="fa-solid fa-arrow-right ml-1"></i>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
