import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import IncidentFilters from "../components/IncidentFilters.jsx";
import IncidentResults from "../components/IncidentResults.jsx";
import Layout from "../components/Layout.jsx";

const EMPTY_FILTERS = { status: "", severity: "", service: "" };

function queryString(filters) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, value);
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}

function IncidentListPage() {
  const [incidents, setIncidents] = useState([]);
  const [services, setServices] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError("");

    Promise.all([
      apiRequest(`/incidents${queryString(filters)}`),
      apiRequest("/stats"),
    ])
      .then(([incidentData, statsData]) => {
        if (!active) return;
        setIncidents(incidentData.incidents);
        setServices(statsData.stats.services);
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
  }, [filters]);

  function changeFilter(field, value) {
    setFilters((current) => ({ ...current, [field]: value }));
  }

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
        <IncidentFilters
          filters={filters}
          services={services}
          onChange={changeFilter}
          onClear={() => setFilters(EMPTY_FILTERS)}
        />
        {error && <p className="error">{error}</p>}
        <IncidentResults incidents={incidents} isLoading={isLoading} />
      </section>
    </Layout>
  );
}

export default IncidentListPage;
