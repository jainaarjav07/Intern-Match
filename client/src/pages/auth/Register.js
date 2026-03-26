import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import Button from "../../components/common/Button";
import Alert from "../../components/common/Alert";
import "./Auth.css";

// ── Password strength calculator ─────────────────────────────────────────────
const getStrength = (pwd) => {
  if (!pwd) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pwd.length >= 8)  score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;

  if (score <= 1) return { score: 1, label: "Weak",   color: "#EF4444" };
  if (score <= 2) return { score: 2, label: "Fair",   color: "#F59E0B" };
  if (score <= 3) return { score: 3, label: "Good",   color: "#3B82F6" };
  if (score <= 4) return { score: 4, label: "Strong", color: "#10B981" };
  return              { score: 5, label: "Very Strong", color: "#00D4C8" };
};

const PasswordStrength = ({ password }) => {
  if (!password) return null;
  const { score, label, color } = getStrength(password);
  const bars = 5;

  return (
    <div className="pwd-strength">
      <div className="pwd-bars">
        {Array.from({ length: bars }).map((_, i) => (
          <div
            key={i}
            className="pwd-bar"
            style={{ background: i < score ? color : "var(--clr-border)" }}
          />
        ))}
      </div>
      <span className="pwd-label" style={{ color }}>{label}</span>
    </div>
  );
};

const PasswordHints = ({ password }) => {
  if (!password) return null;
  const hints = [
    { ok: password.length >= 8,        text: "At least 8 characters" },
    { ok: /[A-Z]/.test(password),      text: "Uppercase letter" },
    { ok: /[0-9]/.test(password),      text: "Number" },
    { ok: /[^A-Za-z0-9]/.test(password), text: "Special character (!@#...)" },
  ];

  return (
    <div className="pwd-hints">
      {hints.map((h) => (
        <span key={h.text} className={`pwd-hint ${h.ok ? "ok" : "dim"}`}>
          {h.ok ? "✓" : "○"} {h.text}
        </span>
      ))}
    </div>
  );
};

// ── Register Page ─────────────────────────────────────────────────────────────
const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "candidate" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showHints, setShowHints] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true); setError("");
    try {
      const user = await register(form);
      navigate(`/${user.role}`);
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-brand">
        <div className="auth-brand-inner">
          <div className="auth-logo-mark">IM</div>
          <h1 className="auth-brand-title">Join InternMatch AI</h1>
          <p className="auth-brand-sub">Connect talent with opportunity using the power of AI</p>
          <ul className="auth-feature-list">
            <li>✦ AI-powered resume parsing</li>
            <li>✦ Smart skill-based matching</li>
            <li>✦ Fairness-aware recommendations</li>
            <li>✦ Gemini AI match explanations</li>
          </ul>
        </div>
      </div>

      <div className="auth-form-side">
        <div className="auth-card">
          <h2 className="auth-title">Create account</h2>
          <p className="auth-subtitle">Get started for free in 30 seconds</p>

          {error && <Alert type="error" message={error} onClose={() => setError("")} />}

          <div className="auth-role-selector">
            {["candidate", "company"].map((r) => (
              <button
                key={r} type="button"
                className={`auth-role-btn ${form.role === r ? "active" : ""}`}
                onClick={() => setForm({ ...form, role: r })}
              >
                <span className="auth-role-icon">{r === "candidate" ? "◎" : "⬡"}</span>
                <span className="auth-role-label">{r === "candidate" ? "I'm a Candidate" : "I'm a Company"}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field">
              <label className="auth-label">{form.role === "company" ? "Company Name" : "Full Name"}</label>
              <input
                name="name" value={form.name} onChange={handleChange} required
                className="auth-input"
                placeholder={form.role === "company" ? "Acme Corp" : "Priya Sharma"}
              />
            </div>
            <div className="auth-field">
              <label className="auth-label">Email address</label>
              <input
                name="email" type="email" value={form.email} onChange={handleChange} required
                className="auth-input" placeholder="you@example.com"
              />
            </div>
            <div className="auth-field">
              <label className="auth-label">
                Password
                {form.password && (
                  <span style={{ float: "right", fontSize: "0.78rem", color: "var(--clr-text-3)", fontWeight: 400 }}>
                    {form.password.length}/128
                  </span>
                )}
              </label>
              <input
                name="password" type="password" value={form.password}
                onChange={handleChange}
                onFocus={() => setShowHints(true)}
                required minLength={8}
                className="auth-input"
                placeholder="Min. 8 characters"
              />
              {/* Live strength meter — shows as you type, NOT an error */}
              <PasswordStrength password={form.password} />
              {showHints && <PasswordHints password={form.password} />}
            </div>
            <Button type="submit" fullWidth loading={loading} size="lg">Create Account</Button>
          </form>

          <p className="auth-footer-text">
            Already have an account? <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;