import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import Layout from "../components/Layout.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";

function IncidentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [incident, setIncident] = useState(null);
  const [users, setUsers] = useState([]);
  const [assigneeId, setAssigneeId] = useState("");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest(`/incidents/${id}`)
      .then(({ incident: record }) => {
        if (active) {
          setIncident(record);
          setAssigneeId(record.assignee?.id || "");
        }
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (user?.role !== "admin" || incident?.status !== "Acknowledged") {
      setUsers([]);
      return undefined;
    }

    let active = true;
    apiRequest("/users")
      .then(({ users: availableUsers }) => {
        if (active) setUsers(availableUsers);
      })
      .catch((requestError) => {
        if (active) setError(requestError.message);
      });

    return () => {
      active = false;
    };
  }, [incident?.status, user?.role]);

  async function updateIncident(path, body) {
    setIsSaving(true);
    setError("");
    try {
      const { incident: updated } = await apiRequest(`/incidents/${id}/${path}`, {
        method: "PATCH",
        body,
      });
      setIncident(updated);
      setAssigneeId(updated.assignee?.id || "");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  }

  const reporter = incident?.createdBy?.name || "Unknown";
  const assignee = incident?.assignee?.name || "Unassigned";
  const canResolve =
    incident?.status === "Acknowledged" &&
    (user?.role === "admin" || incident.assignee?.id === user?.id);
  const timeline = [...(incident?.timeline || [])].sort(
    (left, right) => new Date(left.at) - new Date(right.at),
  );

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
            <section className="incident-actions" aria-label="Incident actions">
              {incident.status === "Open" && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => updateIncident("acknowledge")}
                >
                  Acknowledge
                </button>
              )}
              {canResolve && (
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => updateIncident("resolve")}
                >
                  Resolve
                </button>
              )}
              {incident.status === "Acknowledged" &&
                user?.role === "admin" && (
                  <form
                    className="assign-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      updateIncident("assign", { assigneeId });
                    }}
                  >
                    <label>
                      Assign to
                      <select
                        value={assigneeId}
                        onChange={(event) => setAssigneeId(event.target.value)}
                        required
                      >
                        <option value="" disabled>
                          Select a user
                        </option>
                        {users.map((availableUser) => (
                          <option key={availableUser.id} value={availableUser.id}>
                            {availableUser.name} ({availableUser.role})
                          </option>
                        ))}
                      </select>
                    </label>
                    <button type="submit" disabled={isSaving || !assigneeId}>
                      Assign
                    </button>
                  </form>
                )}
            </section>
            <section className="timeline-section">
              <h2>Timeline</h2>
              {timeline.length === 0 ? (
                <p className="page-message">No timeline entries yet.</p>
              ) : (
                <ol className="incident-timeline">
                  {timeline.map((entry) => (
                    <li key={`${entry.action}-${entry.at}`}>
                      <div>
                        <strong>
                          {entry.action.charAt(0).toUpperCase() +
                            entry.action.slice(1)}
                        </strong>
                        <span> by {entry.by?.name || "Unknown"}</span>
                      </div>
                      <time dateTime={entry.at}>
                        {new Date(entry.at).toLocaleString()}
                      </time>
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </>
        )}
      </section>
    </Layout>
  );
}

export default IncidentDetailPage;
