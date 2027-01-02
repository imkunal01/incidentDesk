import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import Avatar from "../components/Avatar.jsx";
import {
  IconArrowRight,
  IconBoard,
  IconCheck,
  IconClock,
  IconList,
  IconPlus,
  IconSearch,
  IconX,
  IconZap,
} from "../components/Icons.jsx";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
  formatDateTime,
  formatDuration,
  formatRelativeTime,
  shortId,
} from "../utils/format.js";

function buildQuery(params) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value) sp.set(key, value);
  }
  const str = sp.toString();
  return str ? `?${str}` : "";
}

const BOARD_COLUMNS = [
  { status: "Open", label: "Open", cls: "col-open" },
  { status: "Acknowledged", label: "Acknowledged", cls: "col-ack" },
  { status: "Resolved", label: "Resolved", cls: "col-res" },
];

export default function IncidentListPage() {
  const { user } = useAuth();
  const [viewMode, setViewMode] = useState("list");
  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const hasFilters = Boolean(
    statusFilter || severityFilter || serviceFilter || searchQuery.trim(),
  );

  // In board view we always load all statuses so all three columns are populated.
  const effectiveStatus = viewMode === "board" ? "" : statusFilter;

  const query = useMemo(
    () =>
      buildQuery({
        status: effectiveStatus,
        severity: severityFilter,
        service: serviceFilter,
      }),
    [effectiveStatus, severityFilter, serviceFilter],
  );

  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/stats", { signal: controller.signal })
      .then((data) => setServices(data.stats.services || []))
      .catch(() => {});
    return () => controller.abort();
  }, [reloadTick]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");

    api
      .get(`/incidents${query}`, { signal: controller.signal })
      .then((data) => setIncidents(data.incidents))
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
  }, [query, reloadTick]);

  const handleQuickAction = useCallback(async (incidentId, action) => {
    setBusyId(`${action}:${incidentId}`);
    setError("");
    try {
      await api.patch(`/incidents/${incidentId}/${action}`);
      setReloadTick((n) => n + 1);
      window.dispatchEvent(new Event("incidentdesk:updated"));
    } catch (err) {
      setError(err.message || `Unable to ${action} incident.`);
    } finally {
      setBusyId("");
    }
  }, []);

  const visibleIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return incidents;
    return incidents.filter((inc) => {
      return (
        shortId(inc.id).toLowerCase().includes(q) ||
        inc.title.toLowerCase().includes(q) ||
        inc.service.toLowerCase().includes(q) ||
        (inc.createdBy?.name || "").toLowerCase().includes(q) ||
        (inc.assignee?.name || "").toLowerCase().includes(q)
      );
    });
  }, [incidents, searchQuery]);

  function clearFilters() {
    setStatusFilter("");
    setSeverityFilter("");
    setServiceFilter("");
    setSearchQuery("");
  }

  return (
    <div className="page-stack">
      <div className="page-head">
        <div>
          <p className="eyebrow">INCIDENT QUEUE</p>
          <h1>All incidents</h1>
          <p className="page-subtitle">
            Triage production issues in list or Kanban board view.
          </p>
        </div>

        <div className="head-actions">
          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={`toggle-btn${viewMode === "list" ? " is-active" : ""}`}
              onClick={() => setViewMode("list")}
              aria-pressed={viewMode === "list"}
            >
              <IconList size={14} />
              <span>List</span>
            </button>
            <button
              type="button"
              className={`toggle-btn${viewMode === "board" ? " is-active" : ""}`}
              onClick={() => setViewMode("board")}
              aria-pressed={viewMode === "board"}
            >
              <IconBoard size={14} />
              <span>Board</span>
            </button>
          </div>
          <Link className="btn btn-primary" to="/incidents/new">
            <IconPlus size={15} />
            <span>Report incident</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="card toolbar-card">
        {viewMode === "list" ? (
          <div className="segmented" role="tablist" aria-label="Filter by status">
            {["", "Open", "Acknowledged", "Resolved"].map((value) => (
              <button
                key={value || "all"}
                type="button"
                role="tab"
                aria-selected={statusFilter === value}
                className={`seg-tab${statusFilter === value ? " is-active" : ""}`}
                onClick={() => setStatusFilter(value)}
              >
                {value || "All"}
              </button>
            ))}
          </div>
        ) : (
          <span className="board-hint">
            Grouped by lifecycle stage · <strong className="tabular">{visibleIncidents.length}</strong> shown
          </span>
        )}

        <div className="queue-filters">
          <div className="search-box">
            <IconSearch size={14} />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, ID, owner…"
              aria-label="Search incidents"
            />
            {searchQuery && (
              <button
                type="button"
                className="search-clear"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              >
                <IconX size={13} />
              </button>
            )}
          </div>

          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            aria-label="Filter by severity"
          >
            <option value="">All severities</option>
            <option value="SEV1">SEV1</option>
            <option value="SEV2">SEV2</option>
            <option value="SEV3">SEV3</option>
          </select>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            aria-label="Filter by service"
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
              Reset
            </button>
          )}
        </div>
      </section>

      {loading && visibleIncidents.length === 0 ? (
        <section className="card empty-state">
          <div className="spinner" aria-hidden="true" />
          <p>Loading incident queue…</p>
        </section>
      ) : viewMode === "list" ? (
        <section className={`card queue-card${loading && visibleIncidents.length > 0 ? " is-refetching" : ""}`}>
          {visibleIncidents.length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon">
                <IconZap size={20} />
              </span>
              <h3>{hasFilters ? "No incidents match your filters" : "No incidents yet"}</h3>
              <p>
                {hasFilters
                  ? "Adjust or clear filters to view the full queue."
                  : "Create an incident to get started."}
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={clearFilters}
                >
                  Reset filters
                </button>
              ) : (
                <Link className="btn btn-primary btn-sm" to="/incidents/new">
                  <IconPlus size={14} />
                  <span>Report incident</span>
                </Link>
              )}
            </div>
          ) : (
            <ul className="incident-list">
              {visibleIncidents.map((inc) => {
                const isMine = Boolean(user && inc.assignee?.id === user.id);
                const canResolve =
                  inc.status === "Acknowledged" &&
                  Boolean(user && (user.role === "admin" || isMine));
                return (
                <li
                  key={inc.id}
                  className={`incident-row row-sev-${inc.severity.toLowerCase()}`}
                >
                  <div className="row-main">
                    <div className="row-meta-top">
                      <span className="row-id mono">{shortId(inc.id)}</span>
                      <SeverityBadge severity={inc.severity} />
                      <span className="service-chip mono">{inc.service}</span>
                      {inc.status === "Acknowledged" &&
                        (isMine ? (
                          <span className="ownership-tag is-mine">Yours</span>
                        ) : user?.role === "admin" ? (
                          <span className="ownership-tag is-admin">Admin override</span>
                        ) : (
                          <span className="ownership-tag is-locked">Read-only</span>
                        ))}
                    </div>
                    <Link className="row-title" to={`/incidents/${inc.id}`}>
                      {inc.title}
                    </Link>
                    <span className="row-sub">
                      Reported by {inc.createdBy?.name || "Unknown"} ·{" "}
                      {formatDateTime(inc.createdAt)}
                    </span>
                  </div>

                  <div className="row-right">
                    <StatusBadge status={inc.status} />
                    <div className="row-assignee">
                      {inc.assignee ? (
                        <>
                          <Avatar name={inc.assignee.name} size="xs" />
                          <span>{inc.assignee.name}</span>
                        </>
                      ) : (
                        <span className="unassigned-label">Unassigned</span>
                      )}
                    </div>
                    {inc.status === "Open" ? (
                      <button
                        type="button"
                        className="btn btn-ack btn-xs"
                        onClick={() => handleQuickAction(inc.id, "acknowledge")}
                        disabled={Boolean(busyId)}
                      >
                        {busyId === `acknowledge:${inc.id}` ? "Acking…" : "Acknowledge"}
                      </button>
                    ) : canResolve ? (
                      <button
                        type="button"
                        className="btn btn-resolve-soft btn-xs"
                        onClick={() => handleQuickAction(inc.id, "resolve")}
                        disabled={Boolean(busyId)}
                      >
                        {busyId === `resolve:${inc.id}` ? "Resolving…" : "Resolve"}
                      </button>
                    ) : (
                      <Link
                        className="btn btn-ghost btn-xs row-open-link"
                        to={`/incidents/${inc.id}`}
                      >
                        <span>View</span>
                        <IconArrowRight size={12} />
                      </Link>
                    )}
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </section>
      ) : (
        <section className={`kanban-grid${loading && visibleIncidents.length > 0 ? " is-refetching" : ""}`} aria-label="Incident board">
          {BOARD_COLUMNS.map((col) => {
            const items = visibleIncidents.filter(
              (inc) => inc.status === col.status,
            );
            return (
              <div key={col.status} className={`kanban-col ${col.cls}`}>
                <header className="kanban-head">
                  <span className="kanban-dot" aria-hidden="true" />
                  <h2>{col.label}</h2>
                  <span className="kanban-count tabular">{items.length}</span>
                </header>

                <div className="kanban-cards">
                  {items.length === 0 ? (
                    <div className="kanban-empty">No {col.label.toLowerCase()} incidents</div>
                  ) : (
                    items.map((inc) => {
                      const isMine = Boolean(user && inc.assignee?.id === user.id);
                      const canResolve =
                        inc.status === "Acknowledged" &&
                        Boolean(user && (user.role === "admin" || isMine));
                      const resolveMs =
                        inc.status === "Resolved" && inc.resolvedAt && inc.createdAt
                          ? new Date(inc.resolvedAt).getTime() -
                            new Date(inc.createdAt).getTime()
                          : null;
                      return (
                      <article
                        key={inc.id}
                        className={`kanban-card row-sev-${inc.severity.toLowerCase()}`}
                      >
                        <div className="kc-top">
                          <span className="row-id mono">{shortId(inc.id)}</span>
                          <SeverityBadge severity={inc.severity} />
                        </div>
                        <Link className="kc-title" to={`/incidents/${inc.id}`}>
                          {inc.title}
                        </Link>
                        <div className="kc-tags">
                          <span className="service-chip mono">{inc.service}</span>
                          {resolveMs !== null && (
                            <span className="resolved-chip mono">
                              <IconClock size={11} />
                              {formatDuration(resolveMs)}
                            </span>
                          )}
                          {inc.status === "Acknowledged" &&
                            (isMine ? (
                              <span className="ownership-tag is-mine">Yours</span>
                            ) : user?.role === "admin" ? (
                              <span className="ownership-tag is-admin">Override</span>
                            ) : (
                              <span className="ownership-tag is-locked">Read-only</span>
                            ))}
                        </div>
                        <div className="kc-foot">
                          <div className="kc-owner">
                            {inc.assignee ? (
                              <>
                                <Avatar name={inc.assignee.name} size="xs" />
                                <span>{inc.assignee.name}</span>
                              </>
                            ) : (
                              <span className="unassigned-label">Unassigned</span>
                            )}
                          </div>
                          <span className="row-time tabular">
                            {formatRelativeTime(inc.createdAt)}
                          </span>
                        </div>
                        {inc.status === "Open" && (
                          <button
                            type="button"
                            className="btn btn-ack btn-xs btn-block kc-ack"
                            onClick={() => handleQuickAction(inc.id, "acknowledge")}
                            disabled={Boolean(busyId)}
                          >
                            {busyId === `acknowledge:${inc.id}`
                              ? "Acknowledging…"
                              : "Acknowledge"}
                          </button>
                        )}
                        {canResolve && (
                          <button
                            type="button"
                            className="btn btn-resolve-soft btn-xs btn-block kc-ack"
                            onClick={() => handleQuickAction(inc.id, "resolve")}
                            disabled={Boolean(busyId)}
                          >
                            <IconCheck size={12} />
                            <span>
                              {busyId === `resolve:${inc.id}`
                                ? "Resolving…"
                                : "Resolve"}
                            </span>
                          </button>
                        )}
                      </article>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
