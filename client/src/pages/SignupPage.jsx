import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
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
import { useAuth } from "../context/AuthContext.jsx";

export default function SignupPage() {
  const { register, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      await register(name, email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create account.");
      setFieldErrors(fieldErrorsMap(err.details));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <aside className="auth-showcase" aria-hidden="true">
        <div className="showcase-grid" />
        <Link className="showcase-brand" to="/health" tabIndex={-1}>
          <span className="sidebar-logo">
            <LogoMark size={19} />
          </span>
          <span className="showcase-brand-name">IncidentDesk</span>
        </Link>

        <div className="showcase-body">
          <p className="showcase-eyebrow">ON-CALL READY</p>
          <h2>Every incident owned, audited, and measured.</h2>
          <p className="showcase-copy">
            Create an engineer account to report production incidents,
            acknowledge open alerts, resolve assigned issues, and inspect live
            team MTTR.
          </p>

          <div className="showcase-stats">
            <div className="showcase-stat">
              <strong>3</strong>
              <span>Clear lifecycle stages</span>
            </div>
            <div className="showcase-stat">
              <strong>Atomic</strong>
              <span>Zero race conditions</span>
            </div>
            <div className="showcase-stat">
              <strong>Live</strong>
              <span>Severity &amp; MTTR stats</span>
            </div>
          </div>

          <ul className="showcase-features">
            <li>
              <IconShield size={15} />
              <span>Public signups always receive the engineer role</span>
            </li>
            <li>
              <IconZap size={15} />
              <span>Instant acknowledge &amp; audit trail on every change</span>
            </li>
            <li>
              <IconCheckCircle size={15} />
              <span>Admins manage cross-team reassignment securely</span>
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

        <section className="auth-form-wrap" aria-labelledby="signup-heading">
          <p className="eyebrow">CREATE ACCOUNT</p>
          <h1 id="signup-heading">Join IncidentDesk</h1>
          <p className="auth-subtitle">
            New accounts are automatically provisioned as{" "}
            <span className="inline-role">engineer</span>.
          </p>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="signup-name">Full name</label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                required
              />
              {fieldErrors.name && (
                <p className="field-error">{fieldErrors.name}</p>
              )}
            </div>

            <div className="field">
              <label htmlFor="signup-email">Work email</label>
              <input
                id="signup-email"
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
              <label htmlFor="signup-password">Password</label>
              <div className="password-wrap">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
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
              <p className="field-hint">Use at least 8 characters.</p>
              {fieldErrors.password && (
                <p className="field-error">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={submitting}
            >
              <span>{submitting ? "Creating account…" : "Create account"}</span>
              {!submitting && <IconArrowRight size={16} />}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
