import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client.js";
import Avatar from "../components/Avatar.jsx";
import {
  IconAlertTriangle,
  IconArrowLeft,
  IconCheck,
  IconCheckCircle,
  IconClock,
  IconCopy,
  IconFlag,
  IconShield,
  IconUsers,
  IconX,
  IconZap,
} from "../components/Icons.jsx";
import {
  RoleBadge,
  SeverityBadge,
  StatusBadge,
} from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  actionLabel,
  formatDateTime,
  formatDuration,
  formatRelativeTime,
  formatShortTime,
  shortId,
} from "../utils/format.js";

function timelineIcon(action) {
  if (action === "created") return IconFlag;
  if (action === "acknowledged") return IconZap;
  if (action === "reassigned") return IconUsers;
  if (action === "resolved") return IconCheck;
  return IconClock;
}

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
  const [copied, setCopied] = useState(false);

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
    if (!actionSuccess) return undefined;
    const timer = setTimeout(() => setActionSuccess(""), 5000);
    return () => clearTimeout(timer);
  }, [actionSuccess]);

  useEffect(() => {
    if (!isAdmin) return undefined;
    const controller = new AbortController();
    api
      .get("/users", { signal: controller.signal })
      .then((data) => setUsers(data.users || []))
      .catch(() => {});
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
      window.dispatchEvent(new Event("incidentdesk:updated"));
    } catch (err) {
      setActionError(err.message || "Action failed.");
      if (err.status === 409) {
        fetchIncident().catch(() => {});
      }
    } finally {
      setBusyAction("");
    }
  }

  function handleCopyId() {
    if (!incident) return;
    navigator.clipboard
      ?.writeText(incident.id)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      })
      .catch(() => {});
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
      "Incident owner updated.",
    );
  }

  if (loading) {
    return (
      <section className="card empty-state">
        <div className="spinner" aria-hidden="true" />
        <p>Loading incident command room…</p>
      </section>
    );
  }

  if (loadError || !incident) {
    return (
      <div className="page-stack">
        <Link className="back-link" to="/incidents">
          <IconArrowLeft size={15} />
          <span>Back to incidents</span>
        </Link>
        <section className="card status-hero is-degraded" role="alert">
          <span className="status-hero-icon">
            <IconAlertTriangle size={24} />
          </span>
          <div className="status-hero-copy">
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

  const stageIndex =
    incident.status === "Open" ? 0 : incident.status === "Acknowledged" ? 1 : 2;

  const resolutionMs =
    incident.status === "Resolved" && incident.resolvedAt && incident.createdAt
      ? new Date(incident.resolvedAt).getTime() -
        new Date(incident.createdAt).getTime()
      : null;

  return (
    <div className="page-stack">
      <div className="detail-nav-row">
        <Link className="back-link" to="/incidents">
          <IconArrowLeft size={15} />
          <span>Back to incidents</span>
        </Link>
        <button
          type="button"
          className="copy-id-btn mono"
          onClick={handleCopyId}
          title="Copy full MongoDB ID"
        >
          <span>{shortId(incident.id)}</span>
          {copied ? <IconCheck size={13} /> : <IconCopy size={13} />}
          {copied && <span className="copied-label">Copied</span>}
        </button>
      </div>

      <section
        className={`card detail-hero hero-sev-${incident.severity.toLowerCase()}`}
      >
        <div className="detail-badges">
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          <span className="service-chip mono">{incident.service}</span>
        </div>
        <h1>{incident.title}</h1>
        <div className="detail-byline">
          <Avatar name={incident.createdBy?.name || "?"} size="xs" />
          <span>
            Reported by <strong>{incident.createdBy?.name || "Unknown"}</strong> ·{" "}
            <span title={formatDateTime(incident.createdAt)}>
              {formatRelativeTime(incident.createdAt)}
            </span>
          </span>
        </div>

        <ol className={`lifecycle-stepper stage-${stageIndex}`} aria-label="Incident lifecycle progress">
          {[
            { label: "Open", time: incident.createdAt, done: stageIndex > 0, active: stageIndex === 0 },
            { label: "Acknowledged", time: incident.acknowledgedAt, done: stageIndex > 1, active: stageIndex === 1 },
            { label: "Resolved", time: incident.resolvedAt, done: stageIndex === 2, active: stageIndex === 2 },
          ].map((step, idx) => (
            <li
              key={step.label}
              className={`step-node${step.done ? " is-done" : ""}${step.active ? " is-active" : ""}`}
            >
              <span className="step-circle">
                {step.done ? <IconCheck size={13} /> : idx + 1}
              </span>
              <div className="step-copy">
                <strong>{step.label}</strong>
                <span>{step.time ? formatShortTime(step.time) : "Pending"}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {actionError && (
        <div className="alert alert-error" role="alert">
          <span className="alert-text">{actionError}</span>
          <button
            type="button"
            className="alert-close"
            onClick={() => setActionError("")}
            aria-label="Dismiss error"
          >
            <IconX size={14} />
          </button>
        </div>
      )}
      {actionSuccess && (
        <div className="alert alert-success" role="status">
          <IconCheckCircle size={16} />
          <span className="alert-text">{actionSuccess}</span>
          <button
            type="button"
            className="alert-close"
            onClick={() => setActionSuccess("")}
            aria-label="Dismiss notification"
          >
            <IconX size={14} />
          </button>
        </div>
      )}

      <section className="card command-bar" aria-label="Incident actions">
        {incident.status === "Open" && (
          <div className="command-row">
            <div className="command-copy">
              <span className="command-icon is-open">
                <IconZap size={17} />
              </span>
              <div>
                <strong>Awaiting acknowledgement</strong>
                <p>
                  Acknowledge to assign this incident to yourself and start tracking response.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleAcknowledge}
              disabled={Boolean(busyAction)}
            >
              <IconZap size={15} />
              <span>
                {busyAction === "acknowledge"
                  ? "Acknowledging…"
                  : "Acknowledge incident"}
              </span>
            </button>
          </div>
        )}

        {incident.status === "Acknowledged" && (
          <div className="command-stack">
            <div className="command-row">
              <div className="command-copy">
                <span className="command-icon is-ack">
                  <IconShield size={17} />
                </span>
                <div>
                  <strong>
                    {isAssignee
                      ? "You own this incident"
                      : `Assigned to ${incident.assignee?.name || "another user"}`}
                  </strong>
                  <p>
                    {canResolve
                      ? isAssignee
                        ? "Mark as resolved once mitigation is verified in production."
                        : "As an admin, you can resolve this incident on behalf of the owner."
                      : "Only the assigned responder or an admin can resolve this incident."}
                  </p>
                </div>
              </div>
              {canResolve && (
                <button
                  type="button"
                  className="btn btn-success"
                  onClick={handleResolve}
                  disabled={Boolean(busyAction)}
                >
                  <IconCheck size={15} />
                  <span>
                    {busyAction === "resolve"
                      ? "Resolving…"
                      : "Resolve incident"}
                  </span>
                </button>
              )}
            </div>

            {isAdmin && (
              <form className="reassign-strip" onSubmit={handleAssign}>
                <div className="reassign-label">
                  <IconUsers size={15} />
                  <label htmlFor="assign-select">Reassign owner</label>
                </div>
                <div className="reassign-controls">
                  <select
                    id="assign-select"
                    value={selectedAssigneeId}
                    onChange={(e) => setSelectedAssigneeId(e.target.value)}
                  >
                    <option value="">Select user…</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} — {u.role}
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
                    {busyAction === "assign" ? "Assigning…" : "Apply"}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        {incident.status === "Resolved" && (
          <div className="command-row">
            <div className="command-copy">
              <span className="command-icon is-res">
                <IconCheckCircle size={18} />
              </span>
              <div>
                <strong>Incident resolved</strong>
                <p>
                  Closed on {formatDateTime(incident.resolvedAt)}
                  {resolutionMs !== null && (
                    <>
                      {" "}
                      · Total time to resolve:{" "}
                      <strong className="mono">{formatDuration(resolutionMs)}</strong>
                    </>
                  )}
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      <div className="room-grid">
        <div className="room-main">
          <section className="card room-section">
            <h2 className="section-title">Description</h2>
            <p className="description-prose">{incident.description}</p>
          </section>

          <section className="card room-section">
            <div className="section-head-inline">
              <h2 className="section-title">Audit timeline</h2>
              <span className="section-badge tabular">
                {incident.timeline?.length || 0} events
              </span>
            </div>

            {incident.timeline && incident.timeline.length > 0 ? (
              <ol className="audit-track">
                {incident.timeline.map((entry) => {
                  const Icon = timelineIcon(entry.action);
                  return (
                    <li
                      key={entry.id}
                      className={`audit-item audit-${entry.action}`}
                    >
                      <span className="audit-icon">
                        <Icon size={13} />
                      </span>
                      <div className="audit-body">
                        <div className="audit-top">
                          <strong>{actionLabel(entry.action)}</strong>
                          <span
                            className="audit-time tabular"
                            title={formatDateTime(entry.at)}
                          >
                            {formatDateTime(entry.at)}
                          </span>
                        </div>
                        <div className="audit-actor">
                          <Avatar name={entry.by?.name || "?"} size="xs" />
                          <span>{entry.by?.name || "Unknown user"}</span>
                          {entry.by?.role && <RoleBadge role={entry.by.role} />}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="muted-note">No timeline events recorded.</p>
            )}
          </section>
        </div>

        <aside className="card room-section inspector">
          <h2 className="section-title">Properties</h2>
          <dl className="inspector-list">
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
                <span className="service-chip mono">{incident.service}</span>
              </dd>
            </div>
            <div>
              <dt>Incident ID</dt>
              <dd className="mono">{shortId(incident.id)}</dd>
            </div>
            <div>
              <dt>Reporter</dt>
              <dd className="inspector-person">
                <Avatar name={incident.createdBy?.name || "?"} size="xs" />
                <span>{incident.createdBy?.name || "—"}</span>
              </dd>
            </div>
            <div>
              <dt>Assignee</dt>
              <dd className="inspector-person">
                {incident.assignee ? (
                  <>
                    <Avatar name={incident.assignee.name} size="xs" />
                    <span>{incident.assignee.name}</span>
                  </>
                ) : (
                  <span className="unassigned-label">Unassigned</span>
                )}
              </dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd className="tabular">{formatShortTime(incident.createdAt)}</dd>
            </div>
            <div>
              <dt>Acknowledged</dt>
              <dd className="tabular">
                {incident.acknowledgedAt
                  ? formatShortTime(incident.acknowledgedAt)
                  : "—"}
              </dd>
            </div>
            <div>
              <dt>Resolved</dt>
              <dd className="tabular">
                {incident.resolvedAt ? formatShortTime(incident.resolvedAt) : "—"}
              </dd>
            </div>
            {resolutionMs !== null && (
              <div>
                <dt>Time to resolve</dt>
                <dd className="mono text-ok">{formatDuration(resolutionMs)}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}
