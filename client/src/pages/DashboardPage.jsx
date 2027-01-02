import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge.jsx";
import { formatDuration, formatRelativeTime } from "../utils/format.js";

function buildQuery(params) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) sp.set(key, value);
  }
  const str = sp.toString();
  return str ? `?${str}` : "";
}

export default function DashboardPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");

  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const hasFilters = Boolean(statusFilter || severityFilter || serviceFilter);

  const statsQuery = useMemo(
    () => buildQuery({ severity: severityFilter, service: serviceFilter }),
    [severityFilter, serviceFilter],
  );
  const incidentsQuery = useMemo(
    () =>
      buildQuery({
        status: statusFilter,
        severity: severityFilter,
        service: serviceFilter,
      }),
    [statusFilter, severityFilter, serviceFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    Promise.all([
      api.get(`/stats${statsQuery}`, { signal: controller.signal }),
      api.get(`/incidents${incidentsQuery}`, { signal: controller.signal }),
    ])
      .then(([statsData, incidentsData]) => {
        setStats(statsData.stats);
        setIncidents(incidentsData.incidents);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load dashboard data.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [statsQuery, incidentsQuery]);

  function clearFilters() {
    setStatusFilter("");
    setSeverityFilter("");
    setServiceFilter("");
  }

  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="eyebrow">OPERATIONS</p>
          <h1>Incident dashboard</h1>
          <p className="page-intro">
            Live open severity counts, resolution speed, and filtered incident feed.
          </p>
        </div>
        <Link className="btn btn-primary" to="/incidents/new">
          + Report incident
        </Link>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="kpi-grid" aria-label="Incident metrics">
        <article className="kpi-card kpi-sev1">
          <div className="kpi-top">
            <span className="kpi-label">Open SEV1</span>
            <SeverityBadge severity="SEV1" />
          </div>
          <p className="kpi-value">
            {stats ? stats.openBySeverity.SEV1 : "—"}
          </p>
          <p className="kpi-sub">Critical production impact</p>
        </article>

        <article className="kpi-card kpi-sev2">
          <div className="kpi-top">
            <span className="kpi-label">Open SEV2</span>
            <SeverityBadge severity="SEV2" />
          </div>
          <p className="kpi-value">
            {stats ? stats.openBySeverity.SEV2 : "—"}
          </p>
          <p className="kpi-sub">Major degradation</p>
        </article>

        <article className="kpi-card kpi-sev3">
          <div className="kpi-top">
            <span className="kpi-label">Open SEV3</span>
            <SeverityBadge severity="SEV3" />
          </div>
          <p className="kpi-value">
            {stats ? stats.openBySeverity.SEV3 : "—"}
          </p>
          <p className="kpi-sub">Minor or localized issue</p>
        </article>

        <article className="kpi-card kpi-mttr">
          <div className="kpi-top">
            <span className="kpi-label">Avg time to resolve</span>
            <span className="mttr-tag">MTTR</span>
          </div>
          <p className="kpi-value">
            {stats ? formatDuration(stats.avgTimeToResolveMs) : "—"}
          </p>
          <p className="kpi-sub">
            {stats
              ? `${stats.resolvedCount} resolved incident${stats.resolvedCount === 1 ? "" : "s"}`
              : "Loading…"}
          </p>
        </article>
      </section>

      {stats && (
        <section className="status-strip" aria-label="Status totals">
          <div className="strip-item">
            <span className="strip-dot dot-open" aria-hidden="true" />
            <span className="strip-label">Open</span>
            <strong>{stats.totalOpen}</strong>
          </div>
          <div className="strip-item">
            <span className="strip-dot dot-acknowledged" aria-hidden="true" />
            <span className="strip-label">Acknowledged</span>
            <strong>{stats.totalAcknowledged}</strong>
          </div>
          <div className="strip-item">
            <span className="strip-dot dot-resolved" aria-hidden="true" />
            <span className="strip-label">Resolved</span>
            <strong>{stats.totalResolved}</strong>
          </div>
          <span className="strip-note">
            Open severity cards count strictly <code>Open</code> incidents.
          </span>
        </section>
      )}

      <section className="panel" aria-label="Filtered incidents">
        <div className="panel-header">
          <div>
            <h2>Incidents</h2>
            <p>
              {loading
                ? "Refreshing…"
                : `${incidents.length} incident${incidents.length === 1 ? "" : "s"} shown`}
            </p>
          </div>

          <div className="filter-bar">
            <label className="sr-only" htmlFor="dash-status">
              Filter by status
            </label>
            <select
              id="dash-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="Open">Open</option>
              <option value="Acknowledged">Acknowledged</option>
              <option value="Resolved">Resolved</option>
            </select>

            <label className="sr-only" htmlFor="dash-severity">
              Filter by severity
            </label>
            <select
              id="dash-severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="">All severities</option>
              <option value="SEV1">SEV1</option>
              <option value="SEV2">SEV2</option>
              <option value="SEV3">SEV3</option>
            </select>

            <label className="sr-only" htmlFor="dash-service">
              Filter by service
            </label>
            <select
              id="dash-service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
            >
              <option value="">All services</option>
              {(stats?.services || []).map((svc) => (
                <option key={svc} value={svc}>
                  {svc}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={clearFilters}
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {loading && !incidents.length ? (
          <div className="panel-empty">
            <div className="loading-indicator" aria-hidden="true" />
            <p>Loading incidents…</p>
          </div>
        ) : incidents.length === 0 ? (
          <div className="panel-empty">
            <h3>{hasFilters ? "No matching incidents" : "No incidents reported yet"}</h3>
            <p>
              {hasFilters
                ? "Try clearing or adjusting your filters."
                : "Report the first production incident to start tracking response metrics."}
            </p>
            {hasFilters ? (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            ) : (
              <Link className="btn btn-primary btn-sm" to="/incidents/new">
                Report incident
              </Link>
            )}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="incident-table">
              <thead>
                <tr>
                  <th>Severity</th>
                  <th>Incident</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Assignee</th>
                  <th>Reported</th>
                </tr>
              </thead>
              <tbody>
                {incidents.map((inc) => (
                  <tr key={inc.id}>
                    <td>
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td className="cell-title">
                      <Link to={`/incidents/${inc.id}`}>{inc.title}</Link>
                    </td>
                    <td>
                      <span className="service-tag">{inc.service}</span>
                    </td>
                    <td>
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="cell-muted">
                      {inc.assignee ? inc.assignee.name : "Unassigned"}
                    </td>
                    <td className="cell-muted" title={inc.createdAt}>
                      {formatRelativeTime(inc.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
