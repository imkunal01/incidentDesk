import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client.js";
import Avatar from "../components/Avatar.jsx";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowRight,
  IconCheck,
  IconClock,
  IconInfo,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconX,
  IconZap,
} from "../components/Icons.jsx";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import {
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

export default function DashboardPage() {
  const { user } = useAuth();
  const queueRef = useRef(null);

  const [statusFilter, setStatusFilter] = useState("");
  const [severityFilter, setSeverityFilter] = useState("");
  const [serviceFilter, setServiceFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [openAll, setOpenAll] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ackingId, setAckingId] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  const hasFilters = Boolean(
    statusFilter || severityFilter || serviceFilter || searchQuery.trim(),
  );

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
      api.get("/incidents?status=Open", { signal: controller.signal }),
    ])
      .then(([statsData, incidentsData, openData]) => {
        setStats(statsData.stats);
        setIncidents(incidentsData.incidents);
        setOpenAll(openData.incidents);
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
  }, [statsQuery, incidentsQuery, reloadTick]);

  const handleQuickAck = useCallback(async (incidentId) => {
    setAckingId(incidentId);
    setError("");
    try {
      await api.patch(`/incidents/${incidentId}/acknowledge`);
      setReloadTick((n) => n + 1);
      window.dispatchEvent(new Event("incidentdesk:updated"));
    } catch (err) {
      setError(err.message || "Unable to acknowledge incident.");
    } finally {
      setAckingId("");
    }
  }, []);

  const visibleIncidents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return incidents;
    return incidents.filter((inc) => {
      const idMatch = shortId(inc.id).toLowerCase().includes(q);
      const titleMatch = inc.title.toLowerCase().includes(q);
      const svcMatch = inc.service.toLowerCase().includes(q);
      const assigneeMatch = (inc.assignee?.name || "").toLowerCase().includes(q);
      return idMatch || titleMatch || svcMatch || assigneeMatch;
    });
  }, [incidents, searchQuery]);

  // Top services ranked by open incident count.
  const serviceBreakdown = useMemo(() => {
    const counts = {};
    for (const inc of openAll) {
      counts[inc.service] = (counts[inc.service] || 0) + 1;
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5);
  }, [openAll]);

  const totalOpen = stats?.totalOpen ?? 0;
  const totalAck = stats?.totalAcknowledged ?? 0;
  const totalRes = stats?.totalResolved ?? 0;
  const totalAll = totalOpen + totalAck + totalRes;

  const pct = (value, total) =>
    total > 0 ? Math.round((value / total) * 100) : 0;

  const maxSvcCount = serviceBreakdown.length ? serviceBreakdown[0][1] : 1;
  const openServiceCount = useMemo(
    () => new Set(openAll.map((inc) => inc.service)).size,
    [openAll],
  );

  function toggleSeverityKpi(sev) {
    if (statusFilter === "Open" && severityFilter === sev) {
      setStatusFilter("");
      setSeverityFilter("");
    } else {
      setStatusFilter("Open");
      setSeverityFilter(sev);
      queueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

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
          <p className="eyebrow">COMMAND CENTER</p>
          <h1>Operational overview</h1>
          <p className="page-subtitle">
            {stats
              ? openAll.length === 0
                ? "All clear — no open incidents awaiting triage."
                : `${openAll.length} open incident${openAll.length === 1 ? "" : "s"} across ${openServiceCount} service${openServiceCount === 1 ? "" : "s"}${severityFilter || serviceFilter ? " · KPIs filtered" : ""}.`
              : "Live incident metrics, severity breakdown, and triage queue."}
          </p>
        </div>

        <div className="head-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setReloadTick((n) => n + 1)}
            disabled={loading}
          >
            <IconRefresh size={15} className={loading ? "spin" : ""} />
            <span>Refresh</span>
          </button>
          <Link className="btn btn-primary" to="/incidents/new">
            <IconPlus size={15} />
            <span>Report incident</span>
          </Link>
        </div>
      </div>

      {stats && stats.openBySeverity.SEV1 > 0 && (
        <div className="sev1-alert" role="status">
          <span className="sev1-pulse" aria-hidden="true" />
          <IconAlertTriangle size={16} />
          <p>
            <strong>
              {stats.openBySeverity.SEV1} critical SEV1 incident
              {stats.openBySeverity.SEV1 === 1 ? "" : "s"}
            </strong>{" "}
            currently open and unacknowledged.
          </p>
          <button
            type="button"
            className="sev1-alert-btn"
            onClick={() => {
              setStatusFilter("Open");
              setSeverityFilter("SEV1");
              queueRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            <span>Triage SEV1</span>
            <IconArrowRight size={14} />
          </button>
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="kpi-bento" aria-label="Incident key metrics">
        <button
          type="button"
          className={`card kpi-tile kpi-tile-btn kpi-tile-sev1${statusFilter === "Open" && severityFilter === "SEV1" ? " is-selected" : ""}`}
          onClick={() => toggleSeverityKpi("SEV1")}
        >
          <div className="kpi-tile-head">
            <span className="kpi-tile-label">Open SEV1</span>
            <span className="kpi-icon kpi-icon-sev1">
              <IconAlertTriangle size={15} />
            </span>
          </div>
          <div className="kpi-tile-value tabular">
            {stats ? stats.openBySeverity.SEV1 : "—"}
          </div>
          <div className="kpi-meter">
            <div
              className="kpi-meter-fill fill-sev1"
              style={{
                width: `${stats ? pct(stats.openBySeverity.SEV1, totalOpen) : 0}%`,
              }}
            />
          </div>
          <p className="kpi-tile-foot">
            {stats
              ? `${pct(stats.openBySeverity.SEV1, totalOpen)}% of open queue`
              : "Loading…"}
          </p>
        </button>

        <button
          type="button"
          className={`card kpi-tile kpi-tile-btn kpi-tile-sev2${statusFilter === "Open" && severityFilter === "SEV2" ? " is-selected" : ""}`}
          onClick={() => toggleSeverityKpi("SEV2")}
        >
          <div className="kpi-tile-head">
            <span className="kpi-tile-label">Open SEV2</span>
            <span className="kpi-icon kpi-icon-sev2">
              <IconAlertCircle size={15} />
            </span>
          </div>
          <div className="kpi-tile-value tabular">
            {stats ? stats.openBySeverity.SEV2 : "—"}
          </div>
          <div className="kpi-meter">
            <div
              className="kpi-meter-fill fill-sev2"
              style={{
                width: `${stats ? pct(stats.openBySeverity.SEV2, totalOpen) : 0}%`,
              }}
            />
          </div>
          <p className="kpi-tile-foot">
            {stats
              ? `${pct(stats.openBySeverity.SEV2, totalOpen)}% of open queue`
              : "Loading…"}
          </p>
        </button>

        <button
          type="button"
          className={`card kpi-tile kpi-tile-btn kpi-tile-sev3${statusFilter === "Open" && severityFilter === "SEV3" ? " is-selected" : ""}`}
          onClick={() => toggleSeverityKpi("SEV3")}
        >
          <div className="kpi-tile-head">
            <span className="kpi-tile-label">Open SEV3</span>
            <span className="kpi-icon kpi-icon-sev3">
              <IconInfo size={15} />
            </span>
          </div>
          <div className="kpi-tile-value tabular">
            {stats ? stats.openBySeverity.SEV3 : "—"}
          </div>
          <div className="kpi-meter">
            <div
              className="kpi-meter-fill fill-sev3"
              style={{
                width: `${stats ? pct(stats.openBySeverity.SEV3, totalOpen) : 0}%`,
              }}
            />
          </div>
          <p className="kpi-tile-foot">
            {stats
              ? `${pct(stats.openBySeverity.SEV3, totalOpen)}% of open queue`
              : "Loading…"}
          </p>
        </button>

        <article className="card kpi-tile kpi-tile-mttr">
          <div className="kpi-tile-head">
            <span className="kpi-tile-label">Mean time to resolve</span>
            <span className="kpi-icon kpi-icon-mttr">
              <IconClock size={15} />
            </span>
          </div>
          <div className="kpi-tile-value tabular">
            {stats ? formatDuration(stats.avgTimeToResolveMs) : "—"}
          </div>
          <p className="kpi-mttr-pill">MTTR</p>
          <p className="kpi-tile-foot">
            {stats
              ? `Across ${stats.resolvedCount} resolved incident${stats.resolvedCount === 1 ? "" : "s"}`
              : "Loading…"}
          </p>
        </article>
      </section>

      <section className="analytics-grid" aria-label="Incident analytics">
        <article className="card chart-card">
          <div className="chart-head">
            <div>
              <h2>Lifecycle distribution</h2>
              <p>
                {severityFilter || serviceFilter
                  ? "Scoped to active severity/service filters"
                  : "All tracked incidents by current status"}
              </p>
            </div>
            <span className="chart-total tabular">
              {totalAll} total
            </span>
          </div>

          <div className="stacked-bar" role="img" aria-label="Status distribution bar">
            {totalAll === 0 ? (
              <div className="stacked-empty" />
            ) : (
              <>
                {totalOpen > 0 && (
                  <button
                    type="button"
                    className="seg seg-open"
                    style={{ width: `${(totalOpen / totalAll) * 100}%` }}
                    title={`Open: ${totalOpen}`}
                    onClick={() => setStatusFilter("Open")}
                  />
                )}
                {totalAck > 0 && (
                  <button
                    type="button"
                    className="seg seg-ack"
                    style={{ width: `${(totalAck / totalAll) * 100}%` }}
                    title={`Acknowledged: ${totalAck}`}
                    onClick={() => setStatusFilter("Acknowledged")}
                  />
                )}
                {totalRes > 0 && (
                  <button
                    type="button"
                    className="seg seg-res"
                    style={{ width: `${(totalRes / totalAll) * 100}%` }}
                    title={`Resolved: ${totalRes}`}
                    onClick={() => setStatusFilter("Resolved")}
                  />
                )}
              </>
            )}
          </div>

          <div className="legend-grid">
            <button
              type="button"
              className={`legend-item${statusFilter === "Open" ? " is-active" : ""}`}
              onClick={() =>
                setStatusFilter((s) => (s === "Open" ? "" : "Open"))
              }
            >
              <span className="legend-dot seg-open" />
              <span className="legend-label">Open</span>
              <strong className="tabular">{totalOpen}</strong>
              <span className="legend-pct tabular">{pct(totalOpen, totalAll)}%</span>
            </button>
            <button
              type="button"
              className={`legend-item${statusFilter === "Acknowledged" ? " is-active" : ""}`}
              onClick={() =>
                setStatusFilter((s) =>
                  s === "Acknowledged" ? "" : "Acknowledged",
                )
              }
            >
              <span className="legend-dot seg-ack" />
              <span className="legend-label">Acknowledged</span>
              <strong className="tabular">{totalAck}</strong>
              <span className="legend-pct tabular">{pct(totalAck, totalAll)}%</span>
            </button>
            <button
              type="button"
              className={`legend-item${statusFilter === "Resolved" ? " is-active" : ""}`}
              onClick={() =>
                setStatusFilter((s) => (s === "Resolved" ? "" : "Resolved"))
              }
            >
              <span className="legend-dot seg-res" />
              <span className="legend-label">Resolved</span>
              <strong className="tabular">{totalRes}</strong>
              <span className="legend-pct tabular">{pct(totalRes, totalAll)}%</span>
            </button>
          </div>
        </article>

        <article className="card chart-card">
          <div className="chart-head">
            <div>
              <h2>Open load by service</h2>
              <p>Click a service to filter the queue below</p>
            </div>
            <span className="chart-total tabular">
              {openAll.length} open
            </span>
          </div>

          {serviceBreakdown.length === 0 ? (
            <div className="chart-empty">
              <IconCheck size={18} />
              <span>Zero open incidents across all services.</span>
            </div>
          ) : (
            <ul className="service-bars">
              {serviceBreakdown.map(([svc, count]) => (
                <li key={svc}>
                  <button
                    type="button"
                    className={`svc-bar-row${serviceFilter === svc ? " is-active" : ""}`}
                    onClick={() =>
                      setServiceFilter((cur) => (cur === svc ? "" : svc))
                    }
                  >
                    <span className="svc-bar-name mono">{svc}</span>
                    <span className="svc-bar-track">
                      <span
                        className="svc-bar-fill"
                        style={{ width: `${(count / maxSvcCount) * 100}%` }}
                      />
                    </span>
                    <strong className="svc-bar-count tabular">{count}</strong>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section
        ref={queueRef}
        className={`card queue-card${loading && visibleIncidents.length > 0 ? " is-refetching" : ""}`}
        aria-label="Incident feed"
      >
        <div className="queue-top">
          <div className="segmented" role="tablist" aria-label="Filter by status">
            {[
              { value: "", label: "All", count: totalAll },
              { value: "Open", label: "Open", count: totalOpen },
              { value: "Acknowledged", label: "Acknowledged", count: totalAck },
              { value: "Resolved", label: "Resolved", count: totalRes },
            ].map((tab) => (
              <button
                key={tab.value || "all"}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.value}
                className={`seg-tab${statusFilter === tab.value ? " is-active" : ""}`}
                onClick={() => setStatusFilter(tab.value)}
              >
                <span>{tab.label}</span>
                <span className="seg-count tabular">{tab.count}</span>
              </button>
            ))}
          </div>

          <div className="queue-filters">
            <div className="search-box">
              <IconSearch size={14} />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, ID, service…"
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
                Reset
              </button>
            )}
          </div>
        </div>

        {loading && visibleIncidents.length === 0 ? (
          <div className="empty-state">
            <div className="spinner" aria-hidden="true" />
            <p>Loading incidents…</p>
          </div>
        ) : visibleIncidents.length === 0 ? (
          <div className="empty-state">
            <span className="empty-icon">
              <IconZap size={20} />
            </span>
            <h3>{hasFilters ? "No matching incidents" : "No incidents reported yet"}</h3>
            <p>
              {hasFilters
                ? "Try clearing your search or adjusting the active filters."
                : "Report your first production incident to start tracking resolution metrics."}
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
            {visibleIncidents.map((inc) => (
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
                      user &&
                      (inc.assignee?.id === user.id ? (
                        <span className="ownership-tag is-mine">Yours</span>
                      ) : user.role === "admin" ? (
                        <span className="ownership-tag is-admin">Admin override</span>
                      ) : null)}
                  </div>
                  <Link className="row-title" to={`/incidents/${inc.id}`}>
                    {inc.title}
                  </Link>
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
                  <span className="row-time tabular" title={inc.createdAt}>
                    {formatRelativeTime(inc.createdAt)}
                  </span>
                  {inc.status === "Open" ? (
                    <button
                      type="button"
                      className="btn btn-ack btn-xs"
                      onClick={() => handleQuickAck(inc.id)}
                      disabled={ackingId === inc.id}
                    >
                      {ackingId === inc.id ? "Acking…" : "Acknowledge"}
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
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
