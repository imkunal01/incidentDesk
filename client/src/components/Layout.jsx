import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function Layout({ children }) {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link className="brand" to="/dashboard">
          IncidentDesk
        </Link>
        <nav className="app-nav" aria-label="Primary navigation">
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
          <NavLink to="/incidents/new">Create</NavLink>
        </nav>
        <div className="account-menu">
          <span>{user.name}</span>
          <button type="button" className="secondary-button" onClick={logout}>
            Sign out
          </button>
        </div>
      </header>
      <main className="app-content">{children}</main>
    </div>
  );
}

export default Layout;
