import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { fieldErrorsMap } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";

export default function SignupPage() {
  const { register, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="auth-shell">
      <div className="auth-topbar">
        <Link className="brand" to="/health" aria-label="IncidentDesk service health">
          <span className="brand-mark" aria-hidden="true">i</span>
          <span>
            incident<span className="brand-accent">desk</span>
          </span>
        </Link>
        <Link className="auth-health-link" to="/health">
          Service status
        </Link>
      </div>

      <main className="auth-main">
        <section className="auth-card" aria-labelledby="signup-heading">
          <p className="eyebrow">CREATE ACCOUNT</p>
          <h1 id="signup-heading">Join IncidentDesk</h1>
          <p className="auth-subtitle">
            New accounts are provisioned with the <strong>engineer</strong> role.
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
              <label htmlFor="signup-email">Email</label>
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
              <input
                id="signup-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                required
              />
              <p className="field-hint">Minimum 8 characters.</p>
              {fieldErrors.password && (
                <p className="field-error">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting}
            >
              {submitting ? "Creating account…" : "Create account"}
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
