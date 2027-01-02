import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { RoleBadge } from "./StatusBadge.jsx";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const navClass = ({ isActive }) =>
    `nav-link${isActive ? " is-active" : ""}`;

  return (
    <div className="app-shell">
      <header className="topbar app-topbar">
        <Link className="brand" to="/" aria-label="IncidentDesk home">
          <span className="brand-mark" aria-hidden="true">i</span>
          <span>
            incident<span className="brand-accent">desk</span>
          </span>
        </Link>

        <nav className="topbar-nav" aria-label="Primary navigation">
          <NavLink to="/" end className={navClass}>
            Dashboard
          </NavLink>
          <NavLink to="/incidents" end className={navClass}>
            Incidents
          </NavLink>
          <NavLink to="/incidents/new" className={navClass}>
            Report
          </NavLink>
          <NavLink to="/health" className={navClass}>
            Health
          </NavLink>
        </nav>

        <div className="topbar-user">
          {user && (
            <div className="user-summary">
              <span className="user-name" title={user.email}>
                {user.name}
              </span>
              <RoleBadge role={user.role} />
            </div>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleLogout}
          >
            Sign out
          </button>
        </div>
      </header>

      <main className="page-content">
        <Outlet />

        <footer className="page-footer">
          <span>
            <span className="footer-mark" aria-hidden="true">i</span> IncidentDesk
          </span>
          <span>Production incident tracker</span>
        </footer>
      </main>
    </div>
  );
}
