import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { fieldErrorsMap } from "../api/client.js";
import {
  IconActivity,
  IconArrowRight,
  IconCheckCircle,
  IconEye,
  IconEyeOff,
  IconShield,
  IconZap,
  LogoMark,
} from "../components/Icons.jsx";
import { RoleBadge } from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function AuthShowcase() {
  return (
    <aside className="auth-showcase" aria-hidden="true">
      <div className="showcase-grid" />
      <Link className="showcase-brand" to="/health" tabIndex={-1}>
        <span className="sidebar-logo">
          <LogoMark size={19} />
        </span>
        <span className="showcase-brand-name">IncidentDesk</span>
      </Link>

      <div className="showcase-body">
        <p className="showcase-eyebrow">INCIDENT COMMAND WORKBENCH</p>
        <h2>Calm, traceable response when production breaks.</h2>
        <p className="showcase-copy">
          Track every incident from alert to resolution with atomic status
          transitions, role-aware controls, and a tamper-evident audit timeline.
        </p>

        <div className="showcase-preview">
          <div className="preview-head">
            <span className="preview-id">INC-08421</span>
            <span className="preview-sev">SEV1</span>
            <span className="preview-service">payments</span>
            <span className="preview-status">
              <i /> Acknowledged
            </span>
          </div>
          <p className="preview-title">Checkout latency spike in us-east-1</p>
          <div className="preview-timeline">
            <div className="pt-row">
              <span className="pt-dot pt-created" />
              <span>Reported by Maya Chen</span>
              <span className="pt-time">11:02</span>
            </div>
            <div className="pt-row">
              <span className="pt-dot pt-ack" />
              <span>Acknowledged by Alex Rivera</span>
              <span className="pt-time">11:04</span>
            </div>
            <div className="pt-row pt-muted">
              <span className="pt-dot pt-res" />
              <span>Awaiting resolution…</span>
              <span className="pt-time">MTTR live</span>
            </div>
          </div>
        </div>

        <ul className="showcase-features">
          <li>
            <IconZap size={15} />
            <span>Atomic MongoDB transitions prevent race conditions</span>
          </li>
          <li>
            <IconShield size={15} />
            <span>Role-scoped resolution &amp; admin reassignment</span>
          </li>
          <li>
            <IconCheckCircle size={15} />
            <span>Live MTTR &amp; open severity analytics</span>
          </li>
        </ul>
      </div>

      <div className="showcase-foot">
        <Link to="/health" className="showcase-health-link" tabIndex={-1}>
          <IconActivity size={14} />
          <span>View public service status</span>
        </Link>
      </div>
    </aside>
  );
}

export default function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState("");

  const demoAccounts = [
    {
      role: "admin",
      label: "Admin",
      description: "Reassign & resolve any",
      email: (import.meta.env.VITE_DEMO_ADMIN_EMAIL || "").trim(),
      password: import.meta.env.VITE_DEMO_ADMIN_PASSWORD || "",
    },
    {
      role: "engineer",
      label: "Engineer",
      description: "Triage & resolve owned",
      email: (import.meta.env.VITE_DEMO_ENGINEER_EMAIL || "").trim(),
      password: import.meta.env.VITE_DEMO_ENGINEER_PASSWORD || "",
    },
  ].filter((account) => account.email && account.password);

  if (!loading && isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in.");
      setFieldErrors(fieldErrorsMap(err.details));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(account) {
    setError("");
    setFieldErrors({});
    setEmail(account.email);
    setPassword(account.password);
    setDemoLoading(account.role);

    try {
      await login(account.email, account.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || `Unable to sign in as demo ${account.label}.`);
    } finally {
      setDemoLoading("");
    }
  }

  const busy = submitting || Boolean(demoLoading);

  return (
    <div className="auth-layout">
      <AuthShowcase />

      <main className="auth-panel">
        <div className="auth-mobile-brand">
          <Link className="auth-mobile-logo" to="/health">
            <span className="sidebar-logo">
              <LogoMark size={18} />
            </span>
            <span>IncidentDesk</span>
          </Link>
          <Link className="auth-mobile-status" to="/health">
            Status
          </Link>
        </div>

        <section className="auth-form-wrap" aria-labelledby="login-heading">
          <p className="eyebrow">WELCOME BACK</p>
          <h1 id="login-heading">Sign in to your workspace</h1>
          <p className="auth-subtitle">
            Enter your credentials to access the incident command center.
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email">Work email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
              {fieldErrors.email && (
                <p className="field-error">{fieldErrors.email}</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="login-password">Password</label>
              <div className="password-wrap">
                <input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="field-error">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={busy}
            >
              <span>{submitting ? "Signing in…" : "Sign in"}</span>
              {!submitting && <IconArrowRight size={16} />}
            </button>
          </form>

          {demoAccounts.length > 0 && (
            <>
              <div className="demo-divider">
                <span>Quick Demo Access</span>
              </div>
              <div className="demo-panel">
                <div className="demo-buttons">
                  {demoAccounts.map((account) => {
                    const isLoading = demoLoading === account.role;
                    return (
                      <button
                        key={account.role}
                        type="button"
                        className="demo-btn"
                        disabled={busy}
                        onClick={() => handleDemoLogin(account)}
                      >
                        <span className="demo-btn-top">
                          <span>{isLoading ? "Signing in…" : account.label}</span>
                          <RoleBadge role={account.role} />
                        </span>
                        <span className="demo-btn-desc">{account.description}</span>
                        <span className="demo-btn-email mono">{account.email}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="demo-note">
                  One-click sign-in using dedicated evaluation accounts.
                </p>
              </div>
            </>
          )}

          <p className="auth-switch">
            Don&apos;t have an account?{" "}
            <Link to="/signup">Create an engineer account</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
