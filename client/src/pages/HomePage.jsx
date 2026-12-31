import { useAuth } from "../context/AuthContext.jsx";

function HomePage() {
  const { user, logout } = useAuth();

  return (
    <main className="home-card">
      <div>
        <p className="eyebrow">Incident management</p>
        <h1>Welcome, {user.name}</h1>
        <p>
          Signed in as <strong>{user.email}</strong> ({user.role}).
        </p>
        <p>Your IncidentDesk workspace is ready.</p>
      </div>
      <button type="button" className="secondary-button" onClick={logout}>
        Sign out
      </button>
    </main>
  );
}

export default HomePage;
