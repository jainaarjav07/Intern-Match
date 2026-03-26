import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]         = useState(null);
  const [token, setToken]       = useState(localStorage.getItem("token"));
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState(null);
  const bootstrapDone           = React.useRef(false);

  // Bootstrap: verify stored token
  useEffect(() => {
    const init = async () => {
      const stored = localStorage.getItem("token");
      if (!stored) { setLoading(false); bootstrapDone.current = true; return; }
      try {
        api.defaults.headers.common["Authorization"] = `Bearer ${stored}`;
        const { data } = await api.get("/auth/me");
        setUser(data.data.user);
        setToken(stored);
      } catch {
        // Only clear if register/login hasn't already set a fresh token
        if (!bootstrapDone.current) {
          localStorage.removeItem("token");
          delete api.defaults.headers.common["Authorization"];
        }
      } finally {
        setLoading(false);
        bootstrapDone.current = true;
      }
    };
    init();
  }, []);

  const login = useCallback(async (email, password) => {
    setError(null);
    const { data } = await api.post("/auth/login", { email, password });
    const { token: t, user: u } = data.data;
    localStorage.setItem("token", t);
    api.defaults.headers.common["Authorization"] = `Bearer ${t}`;
    bootstrapDone.current = true;
    setToken(t);
    setUser(u);
    setLoading(false);
    return u;
  }, []);

  const register = useCallback(async (payload) => {
    setError(null);
    const { data } = await api.post("/auth/register", payload);
    const { token: t, user: u } = data.data;
    localStorage.setItem("token", t);
    api.defaults.headers.common["Authorization"] = `Bearer ${t}`;
    bootstrapDone.current = true;
    setToken(t);
    setUser(u);
    setLoading(false);
    return u;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    delete api.defaults.headers.common["Authorization"];
    setUser(null);
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, error, login, register, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export default AuthContext;
