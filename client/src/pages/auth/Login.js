import React, { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Button from "../../components/common/Button";
import "./Auth.css";

const Login = () => {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form,    setForm]    = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [toast,   setToast]   = useState({ show: false, msg: "" });
  const timerRef = useRef(null);

  const showToast = useCallback((msg) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ show: true, msg });
    timerRef.current = setTimeout(() => setToast({ show: false, msg: "" }), 6000);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      navigate(`/${user.role}`);
    } catch (err) {
      showToast(err.response?.data?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">

      {/* ── Fixed toast — lives OUTSIDE the card, never re-renders with form ── */}
      <div className={`lp-toast ${toast.show ? "lp-toast-show" : ""}`}>
        <span className="lp-toast-icon">⚠</span>
        <span className="lp-toast-msg">{toast.msg}</span>
        <button className="lp-toast-x" onClick={() => setToast({ show: false, msg: "" })}>✕</button>
        {toast.show && <div className="lp-toast-bar" key={toast.msg} />}
      </div>

      <div className="auth-brand">
        <div className="auth-brand-inner">
          <div className="auth-logo-mark">IM</div>
          <h1 className="auth-brand-title">InternMatch AI</h1>
          <p className="auth-brand-sub">Intelligent internship matching powered by Gemini AI</p>
          <div className="auth-brand-stats">
            <div className="auth-stat"><span className="auth-stat-num">10K+</span><span>Internships</span></div>
            <div className="auth-stat"><span className="auth-stat-num">50K+</span><span>Candidates</span></div>
            <div className="auth-stat"><span className="auth-stat-num">95%</span><span>Match Rate</span></div>
          </div>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <h2 className="auth-title">Welcome back</h2>
          <p className="auth-subtitle">Sign in to your account to continue</p>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">Email address</label>
              <input
                name="email" type="email" value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required className="auth-input" placeholder="you@example.com"
              />
            </div>
            <div className="auth-field">
              <label className="auth-label">Password</label>
              <input
                name="password" type="password" value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required className="auth-input" placeholder="Enter your password"
              />
            </div>
            <Button type="submit" fullWidth loading={loading} size="lg">Sign In</Button>
          </form>

          <p className="auth-footer-text">
            Don't have an account?{" "}
            <Link to="/register" className="auth-link">Create one free</Link>
          </p>

          <div className="auth-demo-accounts">
            <p className="auth-demo-label">Demo accounts</p>
            <div className="auth-demo-chips">
              <button className="auth-demo-chip" onClick={() => setForm({ email: "candidate@demo.com",    password: "Demo1234"  })}>Candidate</button>
              <button className="auth-demo-chip" onClick={() => setForm({ email: "company@demo.com",      password: "Demo1234"  })}>Company</button>
              <button className="auth-demo-chip" onClick={() => setForm({ email: "admin@internmatch.com", password: "Admin@1234" })}>Admin</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;