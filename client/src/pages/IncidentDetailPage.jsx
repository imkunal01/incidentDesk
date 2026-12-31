import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import Layout from "../components/Layout.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

function IncidentDetailPage() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(`/incidents/${id}`)
      .then(({ incident: record }) => {
        if (active) setIncident(record);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const reporter = incident?.createdBy?.name || "Unknown";
  const assignee = incident?.assignee?.name || "Unassigned";

  return (
    <Layout>
      <section className="content-card wide-card">
        <Link className="back-link" to="/incidents">
          Back to incidents
        </Link>
        {error && <p className="error">{error}</p>}
        {!error && !incident && <p className="page-message">Loading incident...</p>}
        {incident && (
          <>
            <div className="page-heading">
              <div>
                <p className="eyebrow">{incident.service}</p>
                <h1>{incident.title}</h1>
              </div>
              <div className="badge-row">
                <StatusBadge severity={incident.severity} />
                <StatusBadge status={incident.status} />
              </div>
            </div>
            <dl className="incident-details">
              <div>
                <dt>Reporter</dt>
                <dd>{reporter}</dd>
              </div>
              <div>
                <dt>Assignee</dt>
                <dd>{assignee}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{new Date(incident.createdAt).toLocaleString()}</dd>
              </div>
            </dl>
            <div className="incident-description">
              <h2>Description</h2>
              <p>{incident.description}</p>
            </div>
          </>
        )}
      </section>
    </Layout>
  );
}

export default IncidentDetailPage;
