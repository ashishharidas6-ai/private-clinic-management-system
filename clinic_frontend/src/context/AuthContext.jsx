import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/client";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
  }, []);

  function checkAuth() {
    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data.user);
        setUserTheme(res.data.user?.role);
      })
      .catch(() => {
        setUser(null);
        document.body.removeAttribute("data-theme");
      })
      .finally(() => setLoading(false));
  }

  async function login(email, password) {
    const res = await api.post("/auth/login", { email, password });
    setUser(res.data.user);
    setUserTheme(res.data.user?.role);
    return res.data;
  }

  function setUserTheme(role) {
    if (!role) {
      document.body.removeAttribute("data-theme");
      return;
    }
    const themeMap = {
      patient: "patient",
      doctor: "doctor",
      admin: "admin",
      staff: "staff",
      manager: "staff",
    };
    document.body.setAttribute("data-theme", themeMap[role] || "patient");
  }

  async function logout() {
    try {
      await api.post("/auth/logout");
    } catch (err) {
      console.error("Logout req failed", err);
    } finally {
      setUser(null);
      document.body.removeAttribute("data-theme");
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
