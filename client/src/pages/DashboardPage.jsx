import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import IncidentFilters from "../components/IncidentFilters.jsx";
import IncidentResults from "../components/IncidentResults.jsx";
import Layout from "../components/Layout.jsx";

const EMPTY_FILTERS = { status: "", severity: "", service: "" };

function queryString(filters, includeStatus = true) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && (includeStatus || key !== "status")) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

function formatDuration(milliseconds) {
  if (milliseconds === null || milliseconds === undefined) return "—";
  if (milliseconds < 60000) return `${(milliseconds / 1000).toFixed(1)} sec`;
  if (milliseconds < 3600000) return `${(milliseconds / 60000).toFixed(1)} min`;
  if (milliseconds < 86400000) return `${(milliseconds / 3600000).toFixed(1)} hr`;
  return `${(milliseconds / 86400000).toFixed(1)} days`;
}

function DashboardPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [stats, setStats] = useState(null);
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    Promise.all([
      apiRequest(`/incidents${queryString(filters)}`),
      apiRequest(`/stats${queryString(filters, false)}`),
    ])
      .then(([incidentData, statsData]) => {
        if (!active) return;
        setIncidents(incidentData.incidents);
        setStats(statsData.stats);
        setServices(statsData.stats.services);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  function changeFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

  return (
    <Layout>
      <section className="content-card wide-card">
        <div className="page-heading">
          <div>
            <p className="eyebrow">Incident overview</p>
            <h1>Dashboard</h1>
          </div>
          <Link className="button-link" to="/incidents/new">
            Create incident
          </Link>
        </div>

        <IncidentFilters
          filters={filters}
          services={services}
          onChange={changeFilter}
          onClear={() => setFilters(EMPTY_FILTERS)}
        />
        {error && <p className="error">{error}</p>}

        {stats && (
          <>
            <h2 className="section-title">Open by severity</h2>
            <div className="metrics-grid">
              {Object.entries(stats.openBySeverity).map(([severity, count]) => (
                <article className="metric-card" key={severity}>
                  <p>{severity}</p>
                  <strong>{count}</strong>
                </article>
              ))}
            </div>
            <h2 className="section-title">Incident metrics</h2>
            <div className="metrics-grid">
              <article className="metric-card">
                <p>Open</p>
                <strong>{stats.totalOpen}</strong>
              </article>
              <article className="metric-card">
                <p>Acknowledged</p>
                <strong>{stats.totalAcknowledged}</strong>
              </article>
              <article className="metric-card">
                <p>Resolved</p>
                <strong>{stats.totalResolved}</strong>
              </article>
              <article className="metric-card">
                <p>Average time to resolve</p>
                <strong>{formatDuration(stats.avgTimeToResolveMs)}</strong>
              </article>
            </div>
          </>
        )}

        <h2 className="section-title">Incidents</h2>
        <IncidentResults incidents={incidents} isLoading={isLoading} />
      </section>
    </Layout>
  );
}

export default DashboardPage;
