import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  IconAlertTriangle,
  IconCheckCircle,
  IconDatabase,
  IconRefresh,
  IconServer,
  LogoMark,
} from "../components/Icons.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { formatDateTime } from "../utils/format.js";

export default function HealthPage() {
  const { isAuthenticated } = useAuth();
  const [health, setHealth] = useState({ state: "checking" });
  const [latencyMs, setLatencyMs] = useState(null);
  const [checkedAt, setCheckedAt] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const apiUrl = import.meta.env.VITE_API_URL;

  const checkHealth = useCallback(
    async (signal) => {
      if (!apiUrl) {
        setHealth({ state: "error", message: "VITE_API_URL is not configured." });
        return;
      }

      setRefreshing(true);
      const t0 = performance.now();
      try {
        const response = await fetch(`${apiUrl.replace(/\/$/, "")}/health`, {
          signal,
        });
        const data = await response.json();
        const elapsed = Math.round(performance.now() - t0);

        if (!response.ok && !data.services) {
          throw new Error(`Health request failed with status ${response.status}.`);
        }

        setLatencyMs(elapsed);
        setCheckedAt(new Date().toISOString());
        setHealth({ state: "ready", data });
      } catch (error) {
        if (error.name !== "AbortError") {
          setLatencyMs(null);
          setCheckedAt(new Date().toISOString());
          setHealth({ state: "error", message: error.message });
        }
      } finally {
        if (!signal?.aborted) {
          setRefreshing(false);
        }
      }
    },
    [apiUrl],
  );

  useEffect(() => {
    const controller = new AbortController();
    checkHealth(controller.signal);
    return () => controller.abort();
  }, [checkHealth]);

  const isHealthy = health.state === "ready" && health.data.status === "ok";

  const content = (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">SYSTEM STATUS</p>
          <h1>Service health</h1>
          <p className="page-subtitle">
            Live availability checks from the IncidentDesk API and database ping.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => checkHealth()}
          disabled={refreshing}
        >
          <IconRefresh size={15} className={refreshing ? "spin" : ""} />
          <span>{refreshing ? "Checking…" : "Run check"}</span>
        </button>
      </div>

      {health.state === "checking" && (
        <section className="card status-hero" aria-live="polite">
          <div className="spinner" aria-hidden="true" />
          <div>
            <h2>Running live health checks…</h2>
            <p>Querying API endpoint and MongoDB cluster connectivity.</p>
          </div>
        </section>
      )}

      {health.state === "ready" && (
        <>
          <section
            className={`card status-hero ${isHealthy ? "is-ok" : "is-degraded"}`}
            aria-live="polite"
          >
            <span className="status-hero-icon">
              {isHealthy ? (
                <IconCheckCircle size={26} />
              ) : (
                <IconAlertTriangle size={26} />
              )}
            </span>
            <div className="status-hero-copy">
              <h2>
                {isHealthy
                  ? "All systems operational"
                  : "Service degradation detected"}
              </h2>
              <p>
                {isHealthy
                  ? "API server and MongoDB database are responding normally."
                  : "One or more connected services failed their health ping."}
              </p>
            </div>
            <div className="status-hero-meta">
              {latencyMs !== null && (
                <div className="hero-metric">
                  <span>Round-trip</span>
                  <strong className="mono">{latencyMs} ms</strong>
                </div>
              )}
              {checkedAt && (
                <div className="hero-metric">
                  <span>Last checked</span>
                  <strong>{formatDateTime(checkedAt)}</strong>
                </div>
              )}
            </div>
          </section>

          <section className="service-cards" aria-label="Connected services">
            {Object.entries(health.data.services).map(([service, status]) => {
              const healthy = status === "healthy";
              const isDb = service === "mongodb";
              return (
                <article key={service} className="card service-tile">
                  <div className="service-tile-head">
                    <span className={`service-tile-icon ${isDb ? "is-db" : "is-api"}`}>
                      {isDb ? <IconDatabase size={20} /> : <IconServer size={20} />}
                    </span>
                    <span
                      className={`badge ${healthy ? "badge-ok" : "badge-err"}`}
                    >
                      <span className="badge-dot" aria-hidden="true" />
                      {healthy ? "Healthy" : "Unhealthy"}
                    </span>
                  </div>
                  <h3>{isDb ? "MongoDB Database" : "IncidentDesk API"}</h3>
                  <p>
                    {isDb
                      ? "Primary document store verified via active { ping: 1 } command."
                      : "Express REST service handling auth, incidents, transitions, and metrics."}
                  </p>
                  <div className="service-tile-foot">
                    <span>Endpoint state</span>
                    <span className={`mono ${healthy ? "text-ok" : "text-err"}`}>
                      {status}
                    </span>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}

      {health.state === "error" && (
        <section className="card status-hero is-degraded" role="alert">
          <span className="status-hero-icon">
            <IconAlertTriangle size={26} />
          </span>
          <div className="status-hero-copy">
            <h2>Unable to reach IncidentDesk API</h2>
            <p>{health.message}</p>
            <p className="muted-note">
              Confirm the backend server is running and <code>VITE_API_URL</code>{" "}
              is configured correctly.
            </p>
          </div>
        </section>
      )}
    </div>
  );

  if (isAuthenticated) {
    return content;
  }

  return (
    <div className="public-shell">
      <header className="public-topbar">
        <Link className="public-brand" to="/health">
          <span className="sidebar-logo">
            <LogoMark size={18} />
          </span>
          <span>IncidentDesk</span>
        </Link>
        <div className="public-actions">
          <Link className="btn btn-ghost btn-sm" to="/login">
            Sign in
          </Link>
          <Link className="btn btn-primary btn-sm" to="/signup">
            Create account
          </Link>
        </div>
      </header>
      <main className="public-main">{content}</main>
    </div>
  );
}
