import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import Layout from "../components/Layout.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

function IncidentListPage() {
  const [incidents, setIncidents] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    apiRequest("/incidents")
      .then(({ incidents: records }) => {
        if (active) setIncidents(records);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <Layout>
      <section className="content-card wide-card">
        <div className="page-heading">
          <div>
            <p className="eyebrow">All incidents</p>
            <h1>Incident list</h1>
          </div>
          <Link className="button-link" to="/incidents/new">
            Create incident
          </Link>
        </div>
        {isLoading && <p className="page-message">Loading incidents...</p>}
        {error && <p className="error">{error}</p>}
        {!isLoading && !error && incidents.length === 0 && (
          <p className="page-message">No incidents have been created.</p>
        )}
        {incidents.length > 0 && (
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
        )}
      </section>
    </Layout>
  );
}

export default IncidentListPage;
