import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import {
  RoleBadge,
  SeverityBadge,
  StatusBadge,
} from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { actionLabel, formatDateTime, formatDuration } from "../utils/format.js";

export default function IncidentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [selectedAssigneeId, setSelectedAssigneeId] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [busyAction, setBusyAction] = useState("");

  const isAdmin = user?.role === "admin";

  const fetchIncident = useCallback(
    async (signal) => {
      const data = await api.get(`/incidents/${id}`, { signal });
      setIncident(data.incident);
      setSelectedAssigneeId(data.incident.assignee?.id || "");
    },
    [id],
  );

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError("");
    setActionError("");
    setActionSuccess("");

    fetchIncident(controller.signal)
      .catch((err) => {
        if (err.name !== "AbortError") {
          setLoadError(err.message || "Unable to load incident.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [fetchIncident]);

  useEffect(() => {
    if (!isAdmin) {
      return undefined;
    }
    const controller = new AbortController();
    api
      .get("/users", { signal: controller.signal })
      .then((data) => setUsers(data.users || []))
      .catch(() => {
        // Admin reassign dropdown handles missing users gracefully.
      });
    return () => controller.abort();
  }, [isAdmin]);

  async function runAction(name, fn, successMessage) {
    setActionError("");
    setActionSuccess("");
    setBusyAction(name);
    try {
      const data = await fn();
      setIncident(data.incident);
      setSelectedAssigneeId(data.incident.assignee?.id || "");
      setActionSuccess(successMessage);
    } catch (err) {
      setActionError(err.message || "Action failed.");
      if (err.status === 409) {
        fetchIncident().catch(() => {});
      }
    } finally {
      setBusyAction("");
    }
  }

  function handleAcknowledge() {
    runAction(
      "acknowledge",
      () => api.patch(`/incidents/${id}/acknowledge`),
      "Incident acknowledged and assigned to you.",
    );
  }

  function handleResolve() {
    runAction(
      "resolve",
      () => api.patch(`/incidents/${id}/resolve`),
      "Incident marked as resolved.",
    );
  }

  function handleAssign(event) {
    event.preventDefault();
    if (!selectedAssigneeId) {
      setActionError("Select a user to assign this incident.");
      return;
    }
    runAction(
      "assign",
      () =>
        api.patch(`/incidents/${id}/assign`, {
          assigneeId: selectedAssigneeId,
        }),
      "Incident assignee updated.",
    );
  }

  if (loading) {
    return (
      <section className="overview-card loading-card" aria-live="polite">
        <div className="loading-indicator" aria-hidden="true" />
        <div>
          <h2>Loading incident</h2>
          <p>Fetching details and audit timeline…</p>
        </div>
      </section>
    );
  }

  if (loadError || !incident) {
    return (
      <div>
        <Link className="back-link" to="/incidents">
          ← Back to incidents
        </Link>
        <section className="error-card" role="alert">
          <span className="error-icon" aria-hidden="true">!</span>
          <div>
            <h2>Unable to load incident</h2>
            <p>{loadError || "Incident not found."}</p>
          </div>
        </section>
      </div>
    );
  }

  const isAssignee = Boolean(
    user && incident.assignee && incident.assignee.id === user.id,
  );
  const canResolve =
    incident.status === "Acknowledged" && (isAdmin || isAssignee);
  const resolutionMs =
    incident.status === "Resolved" && incident.resolvedAt && incident.createdAt
      ? new Date(incident.resolvedAt).getTime() -
        new Date(incident.createdAt).getTime()
      : null;

  return (
    <div>
      <Link className="back-link" to="/incidents">
        ← Back to incidents
      </Link>

      <div className="detail-header">
        <div className="detail-badges">
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          <span className="service-tag">{incident.service}</span>
        </div>
        <h1>{incident.title}</h1>
        <p className="detail-subtitle">
          Reported by <strong>{incident.createdBy?.name || "Unknown"}</strong> on{" "}
          {formatDateTime(incident.createdAt)}
        </p>
      </div>

      {actionError && (
        <div className="alert alert-error" role="alert">
          {actionError}
        </div>
      )}
      {actionSuccess && (
        <div className="alert alert-success" role="status">
          {actionSuccess}
        </div>
      )}

      <section className="action-bar" aria-label="Incident actions">
        {incident.status === "Open" && (
          <>
            <p className="action-copy">
              Acknowledge this incident to take ownership and begin investigation.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAcknowledge}
              disabled={Boolean(busyAction)}
            >
              {busyAction === "acknowledge"
                ? "Acknowledging…"
                : "Acknowledge incident"}
            </button>
          </>
        )}

        {incident.status === "Acknowledged" && (
          <div className="action-acknowledged">
            <div className="action-resolve-row">
              {canResolve ? (
                <>
                  <p className="action-copy">
                    {isAssignee
                      ? "You are assigned to this incident."
                      : `Assigned to ${incident.assignee?.name || "another user"}. As an admin, you can resolve it.`}
                  </p>
                  <button
                    type="button"
                    className="btn btn-success"
                    onClick={handleResolve}
                    disabled={Boolean(busyAction)}
                  >
                    {busyAction === "resolve"
                      ? "Resolving…"
                      : "Resolve incident"}
                  </button>
                </>
              ) : (
                <p className="action-copy">
                  Assigned to{" "}
                  <strong>{incident.assignee?.name || "another user"}</strong>.
                  Only the assignee or an admin can resolve this incident.
                </p>
              )}
            </div>

            {isAdmin && (
              <form className="reassign-form" onSubmit={handleAssign}>
                <label htmlFor="assign-select">Reassign to</label>
                <select
                  id="assign-select"
                  value={selectedAssigneeId}
                  onChange={(e) => setSelectedAssigneeId(e.target.value)}
                >
                  <option value="">Select user…</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.role})
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="btn btn-secondary btn-sm"
                  disabled={
                    Boolean(busyAction) ||
                    !selectedAssigneeId ||
                    selectedAssigneeId === incident.assignee?.id
                  }
                >
                  {busyAction === "assign" ? "Assigning…" : "Assign"}
                </button>
              </form>
            )}
          </div>
        )}

        {incident.status === "Resolved" && (
          <div className="resolved-banner">
            <span className="status-indicator" aria-hidden="true" />
            <p className="action-copy">
              Resolved on <strong>{formatDateTime(incident.resolvedAt)}</strong>
              {resolutionMs !== null && (
                <> — Time to resolve: <strong>{formatDuration(resolutionMs)}</strong></>
              )}
            </p>
          </div>
        )}
      </section>

      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel detail-card">
            <h2>Description</h2>
            <p className="description-body">{incident.description}</p>
          </section>

          <section className="panel detail-card">
            <h2>Audit timeline</h2>
            {incident.timeline && incident.timeline.length > 0 ? (
              <ol className="timeline">
                {incident.timeline.map((entry) => (
                  <li key={entry.id} className={`timeline-item timeline-${entry.action}`}>
                    <span className="timeline-dot" aria-hidden="true" />
                    <div className="timeline-content">
                      <div className="timeline-top">
                        <strong>{actionLabel(entry.action)}</strong>
                        <span className="timeline-time">
                          {formatDateTime(entry.at)}
                        </span>
                      </div>
                      <p className="timeline-actor">
                        by {entry.by?.name || "Unknown user"}{" "}
                        {entry.by?.role && <RoleBadge role={entry.by.role} />}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="cell-muted">No timeline entries recorded.</p>
            )}
          </section>
        </div>

        <aside className="panel detail-card detail-meta">
          <h2>Details</h2>
          <dl className="meta-list">
            <div>
              <dt>Status</dt>
              <dd>
                <StatusBadge status={incident.status} />
              </dd>
            </div>
            <div>
              <dt>Severity</dt>
              <dd>
                <SeverityBadge severity={incident.severity} />
              </dd>
            </div>
            <div>
              <dt>Service</dt>
              <dd>
                <span className="service-tag">{incident.service}</span>
              </dd>
            </div>
            <div>
              <dt>Reported by</dt>
              <dd>{incident.createdBy?.name || "—"}</dd>
            </div>
            <div>
              <dt>Assignee</dt>
              <dd>{incident.assignee ? incident.assignee.name : "Unassigned"}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDateTime(incident.createdAt)}</dd>
            </div>
            <div>
              <dt>Acknowledged</dt>
              <dd>{formatDateTime(incident.acknowledgedAt)}</dd>
            </div>
            <div>
              <dt>Resolved</dt>
              <dd>{formatDateTime(incident.resolvedAt)}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
