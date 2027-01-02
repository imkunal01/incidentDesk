import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge.jsx";
import { formatDateTime } from "../utils/format.js";

function buildQuery(params) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) sp.set(key, value);
  }
  const str = sp.toString();
  return str ? `?${str}` : "";
}

export default function IncidentListPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const hasFilters = Boolean(statusFilter || severityFilter || serviceFilter);
  const query = useMemo(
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
    api
      .get("/stats", { signal: controller.signal })
      .then((data) => setServices(data.stats.services || []))
      .catch(() => {
        // Service dropdown falls back to services present in list response.
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    api
      .get(`/incidents${query}`, { signal: controller.signal })
      .then((data) => {
        setIncidents(data.incidents);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load incidents.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [query]);

  function clearFilters() {
    setStatusFilter("");
    setSeverityFilter("");
    setServiceFilter("");
  }

  return (
    <div>
      <div className="page-heading">
        <div>
          <p className="eyebrow">INCIDENTS</p>
          <h1>All incidents</h1>
          <p className="page-intro">
            Browse, filter, and open any incident to inspect its audit timeline and actions.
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

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>Incident directory</h2>
            <p>
              {loading
                ? "Loading…"
                : `${incidents.length} record${incidents.length === 1 ? "" : "s"}`}
            </p>
          </div>

          <div className="filter-bar">
            <label className="sr-only" htmlFor="list-status">
              Filter by status
            </label>
            <select
              id="list-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="Open">Open</option>
              <option value="Acknowledged">Acknowledged</option>
              <option value="Resolved">Resolved</option>
            </select>

            <label className="sr-only" htmlFor="list-severity">
              Filter by severity
            </label>
            <select
              id="list-severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="">All severities</option>
              <option value="SEV1">SEV1</option>
              <option value="SEV2">SEV2</option>
              <option value="SEV3">SEV3</option>
            </select>

            <label className="sr-only" htmlFor="list-service">
              Filter by service
            </label>
            <select
              id="list-service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
            >
              <option value="">All services</option>
              {services.map((svc) => (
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
            <h3>{hasFilters ? "No incidents match your filters" : "No incidents yet"}</h3>
            <p>
              {hasFilters
                ? "Clear filters to view all incidents."
                : "Create an incident to get started."}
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
                  <th>Title</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Reporter</th>
                  <th>Assignee</th>
                  <th>Created</th>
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
                      {inc.createdBy ? inc.createdBy.name : "—"}
                    </td>
                    <td className="cell-muted">
                      {inc.assignee ? inc.assignee.name : "Unassigned"}
                    </td>
                    <td className="cell-muted">
                      {formatDateTime(inc.createdAt)}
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
