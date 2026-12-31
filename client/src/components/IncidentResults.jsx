import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge.jsx";

function IncidentResults({ incidents, isLoading }) {
  if (isLoading) {
    return <p className="page-message">Loading incidents...</p>;
  }
  if (incidents.length === 0) {
    return <p className="page-message">No incidents match these filters.</p>;
  }

  return (
    <div className="incident-list">
      {incidents.map((incident) => (
        <Link
          className="incident-row"
          key={incident.id}
          to={`/incidents/${incident.id}`}
        >
          <div>
            <h2>{incident.title}</h2>
            <p>{incident.service}</p>
          </div>
          <div className="badge-row">
            <StatusBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </div>
        </Link>
      ))}
    </div>
  );
}

export default IncidentResults;
