import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function ProtectedRoute({ children }) {
  const { user, isLoading, error } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <p className="page-message">Loading your account...</p>;
  }
  if (error) {
    return (
      <main className="auth-card">
        <p role="alert" className="error">{error}</p>
        <Link to="/login">Sign in again</Link>
      </main>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}

export default ProtectedRoute;
