import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function HealthPage() {
  const { isAuthenticated } = useAuth();
  const [health, setHealth] = useState({ state: "checking" });
  const apiUrl = import.meta.env.VITE_API_URL;

  useEffect(() => {
    if (!apiUrl) {
      setHealth({ state: "error", message: "VITE_API_URL is not configured." });
      return undefined;
    }

    const controller = new AbortController();

    fetch(`${apiUrl.replace(/\/$/, "")}/health`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok && !data.services) {
          throw new Error(`Health request failed with status ${response.status}.`);
        }
        return data;
      })
      .then((data) => setHealth({ state: "ready", data }))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setHealth({ state: "error", message: error.message });
        }
      });

    return () => controller.abort();
  }, [apiUrl]);

  const isHealthy = health.state === "ready" && health.data.status === "ok";

  const content = (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OPERATIONS</p>
          <h1>Service health</h1>
          <p className="page-intro">
            A live overview of the services powering IncidentDesk.
          </p>
        </div>
        {health.state === "ready" && (
          <div
            className={`overall-status ${isHealthy ? "is-healthy" : "is-degraded"}`}
            role="status"
          >
            <span className="status-indicator" aria-hidden="true" />
            {isHealthy ? "All systems operational" : "Service degraded"}
          </div>
        )}
      </div>

      {health.state === "checking" && (
        <section className="overview-card loading-card" aria-live="polite">
          <div className="loading-indicator" aria-hidden="true" />
          <div>
            <h2>Connecting to IncidentDesk</h2>
            <p>Checking API and database health…</p>
          </div>
        </section>
      )}

      {health.state === "ready" && (
        <>
          <section
            className={`overview-card ${isHealthy ? "overview-healthy" : "overview-degraded"}`}
            aria-live="polite"
          >
            <div className="overview-orbit" aria-hidden="true">
              <span className="orbit-core" />
              <span className="orbit-ring orbit-ring-outer" />
              <span className="orbit-ring orbit-ring-inner" />
            </div>
            <div className="overview-copy">
              <p className="eyebrow">CURRENT SYSTEM STATUS</p>
              <h2>
                {isHealthy
                  ? "Everything is running smoothly."
                  : "Some services need attention."}
              </h2>
              <p>
                {isHealthy
                  ? "The API and its connected services are responding normally."
                  : "Review the service details below to see what is affected."}
              </p>
            </div>
            <span className="overview-status-label">
              {isHealthy ? "OPERATIONAL" : "DEGRADED"}
            </span>
          </section>

          <div className="section-heading">
            <div>
              <h2>Connected services</h2>
              <p>Health checks from the IncidentDesk API.</p>
            </div>
            <span className="service-count">
              {Object.keys(health.data.services).length} SERVICES
            </span>
          </div>
          <section className="service-grid" aria-label="Connected service health">
            {Object.entries(health.data.services).map(([service, status]) => {
              const healthy = status === "healthy";
              const serviceName =
                service === "mongodb" ? "MongoDB" : service.toUpperCase();
              return (
                <article className="service-card" key={service}>
                  <div className="service-card-heading">
                    <span
                      className={`service-icon service-icon-${service}`}
                      aria-hidden="true"
                    >
                      {service === "mongodb" ? "DB" : "API"}
                    </span>
                    <span
                      className={`service-badge ${healthy ? "is-healthy" : "is-unhealthy"}`}
                    >
                      <span className="status-indicator" aria-hidden="true" />
                      {healthy ? "Healthy" : "Unhealthy"}
                    </span>
                  </div>
                  <h3>{serviceName}</h3>
                  <p className="service-description">
                    {service === "mongodb"
                      ? "Incident data storage"
                      : "Application programming interface"}
                  </p>
                  <div className="service-card-footer">
                    <span>Service status</span>
                    <span
                      className={`service-state ${healthy ? "text-healthy" : "text-unhealthy"}`}
                    >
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
        <section className="error-card" role="alert">
          <span className="error-icon" aria-hidden="true">!</span>
          <div>
            <h2>Unable to load service health</h2>
            <p>{health.message}</p>
            <p className="error-hint">
              Check that the API is running and the client API URL is configured.
            </p>
          </div>
        </section>
      )}
    </>
  );

  if (isAuthenticated) {
    return content;
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link className="brand" to="/" aria-label="IncidentDesk home">
          <span className="brand-mark" aria-hidden="true">i</span>
          <span>
            incident<span className="brand-accent">desk</span>
          </span>
        </Link>
        <div className="topbar-context">
          <span className="context-dot" aria-hidden="true" />
          System overview
        </div>
        <div className="topbar-auth-links">
          <Link className="btn btn-ghost btn-sm" to="/login">
            Sign in
          </Link>
          <Link className="btn btn-primary btn-sm" to="/signup">
            Sign up
          </Link>
        </div>
      </header>

      <main className="page-content">
        {content}
        <footer className="page-footer">
          <span>
            <span className="footer-mark" aria-hidden="true">i</span> IncidentDesk
          </span>
          <span>Service health overview</span>
        </footer>
      </main>
    </div>
  );
}
