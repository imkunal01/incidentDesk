import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { api } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import Avatar from "./Avatar.jsx";
import {
  IconActivity,
  IconGrid,
  IconList,
  IconLogOut,
  IconMenu,
  IconPlus,
  IconX,
  LogoMark,
} from "./Icons.jsx";
import { RoleBadge } from "./StatusBadge.jsx";
import { shortId } from "../utils/format.js";

function getBreadcrumb(pathname) {
  if (pathname === "/") return ["Workspace", "Command Center"];
  if (pathname === "/incidents") return ["Workspace", "Incidents"];
  if (pathname === "/incidents/new") return ["Incidents", "Report incident"];
  if (pathname.startsWith("/incidents/")) {
    const id = pathname.slice("/incidents/".length);
    return ["Incidents", shortId(id)];
  }
  if (pathname === "/health") return ["System", "Service health"];
  return ["Workspace", "IncidentDesk"];
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [openCount, setOpenCount] = useState(null);
  const [systemStatus, setSystemStatus] = useState("checking");

  // Close mobile drawer on route change.
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Close mobile drawer on Escape key.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    function onEsc(event) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [mobileOpen]);

  // Global keyboard shortcut: press "N" outside inputs to report a new incident.
  useEffect(() => {
    function onKeyDown(event) {
      const tag = event.target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        event.target?.isContentEditable ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      if (event.key.toLowerCase() === "n" && location.pathname !== "/incidents/new") {
        event.preventDefault();
        navigate("/incidents/new");
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate, location.pathname]);

  // Keep sidebar open-incident count and health indicator fresh on navigation & mutations.
  useEffect(() => {
    let activeController = null;

    function refreshMeta() {
      if (activeController) activeController.abort();
      activeController = new AbortController();
      const { signal } = activeController;

      api
        .get("/stats", { signal })
        .then((data) => {
          setOpenCount(data.stats?.totalOpen ?? null);
        })
        .catch(() => {});

      api
        .get("/health", { signal, skipAuthRedirect: true })
        .then((data) => {
          setSystemStatus(data.status === "ok" ? "ok" : "degraded");
        })
        .catch((err) => {
          if (err.name !== "AbortError") {
            setSystemStatus(err.status === 503 ? "degraded" : "offline");
          }
        });
    }

    refreshMeta();
    window.addEventListener("incidentdesk:updated", refreshMeta);

    return () => {
      window.removeEventListener("incidentdesk:updated", refreshMeta);
      if (activeController) activeController.abort();
    };
  }, [location.pathname]);

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const [section, page] = getBreadcrumb(location.pathname);

  const navClass = ({ isActive }) =>
    `sidebar-link${isActive ? " is-active" : ""}`;

  const statusMeta =
    systemStatus === "ok"
      ? { cls: "ok", label: "All systems operational" }
      : systemStatus === "degraded"
        ? { cls: "degraded", label: "Service degraded" }
        : systemStatus === "offline"
          ? { cls: "degraded", label: "API unreachable" }
          : { cls: "checking", label: "Checking status…" };

  return (
    <div className="workspace-shell">
      {mobileOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`sidebar${mobileOpen ? " is-open" : ""}`}>
        <div className="sidebar-header">
          <Link className="sidebar-brand" to="/" aria-label="IncidentDesk home">
            <span className="sidebar-logo">
              <LogoMark size={19} />
            </span>
            <span className="sidebar-brand-copy">
              <span className="sidebar-brand-name">IncidentDesk</span>
              <span className="sidebar-brand-sub">Production Ops</span>
            </span>
          </Link>
          <button
            type="button"
            className="sidebar-close"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <IconX size={18} />
          </button>
        </div>

        <Link className="sidebar-cta" to="/incidents/new">
          <IconPlus size={16} />
          <span>Report incident</span>
          <kbd className="kbd kbd-dark">N</kbd>
        </Link>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <p className="sidebar-group-label">Workspace</p>
          <NavLink to="/" end className={navClass}>
            <IconGrid size={16} />
            <span>Command Center</span>
          </NavLink>
          <NavLink
            to="/incidents"
            className={({ isActive }) =>
              `sidebar-link${isActive && location.pathname !== "/incidents/new" ? " is-active" : ""}`
            }
          >
            <IconList size={16} />
            <span>Incidents</span>
            {openCount !== null && openCount > 0 && (
              <span className="nav-counter" title={`${openCount} open`}>
                {openCount}
              </span>
            )}
          </NavLink>

          <p className="sidebar-group-label">System</p>
          <NavLink to="/health" className={navClass}>
            <IconActivity size={16} />
            <span>Service Health</span>
            <span
              className={`health-dot health-dot-${statusMeta.cls}`}
              aria-hidden="true"
            />
          </NavLink>
        </nav>

        <div className="sidebar-footer">
          {user && (
            <div className="operator-card">
              <Avatar name={user.name} size="md" dark />
              <div className="operator-meta">
                <span className="operator-name" title={user.email}>
                  {user.name}
                </span>
                <RoleBadge role={user.role} subtle />
              </div>
              <button
                type="button"
                className="operator-logout"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
              >
                <IconLogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="workspace-main">
        <header className="context-bar">
          <div className="context-left">
            <button
              type="button"
              className="menu-toggle"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <IconMenu size={18} />
            </button>
            <div className="breadcrumb">
              <span className="breadcrumb-section">{section}</span>
              <span className="breadcrumb-sep" aria-hidden="true">/</span>
              <span className="breadcrumb-page">{page}</span>
            </div>
          </div>

          <div className="context-right">
            <span className="shortcut-hint">
              Press <kbd className="kbd">N</kbd> to report
            </span>
            <Link to="/health" className={`system-pill system-pill-${statusMeta.cls}`}>
              <span className={`health-dot health-dot-${statusMeta.cls}`} />
              <span>{statusMeta.label}</span>
            </Link>
          </div>
        </header>

        <main className="workspace-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
