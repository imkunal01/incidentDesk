import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, fieldErrorsMap } from "../api/client.js";

const SEVERITY_OPTIONS = [
  { value: "SEV1", label: "SEV1", hint: "Critical outage or widespread impact" },
  { value: "SEV2", label: "SEV2", hint: "Major feature degradation" },
  { value: "SEV3", label: "SEV3", hint: "Minor or localized issue" },
];

export default function CreateIncidentPage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [service, setService] = useState("");
  const [severity, setSeverity] = useState("SEV2");
  const [description, setDescription] = useState("");
  const [knownServices, setKnownServices] = useState([]);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    api
      .get("/stats", { signal: controller.signal })
      .then((data) => setKnownServices(data.stats.services || []))
      .catch(() => {
        // Optional suggestions only.
      });
    return () => controller.abort();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      const data = await api.post("/incidents", {
        title,
        service,
        severity,
        description,
      });
      navigate(`/incidents/${data.incident.id}`, { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create incident.");
      setFieldErrors(fieldErrorsMap(err.details));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <Link className="back-link" to="/incidents">
        ← Back to incidents
      </Link>

      <div className="page-heading">
        <div>
          <p className="eyebrow">NEW INCIDENT</p>
          <h1>Report an incident</h1>
          <p className="page-intro">
            New incidents start as <strong>Open</strong> and unassigned until acknowledged.
          </p>
        </div>
      </div>

      <section className="panel form-panel">
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="inc-title">Title</label>
            <input
              id="inc-title"
              type="text"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Checkout API returning elevated 502 responses"
              required
            />
            {fieldErrors.title && (
              <p className="field-error">{fieldErrors.title}</p>
            )}
          </div>

          <div className="field">
            <label htmlFor="inc-service">Affected service</label>
            <input
              id="inc-service"
              type="text"
              maxLength={80}
              list="service-suggestions"
              value={service}
              onChange={(e) => setService(e.target.value)}
              placeholder="e.g., payments, auth, gateway"
              required
            />
            <datalist id="service-suggestions">
              {knownServices.map((svc) => (
                <option key={svc} value={svc} />
              ))}
            </datalist>
            {fieldErrors.service && (
              <p className="field-error">{fieldErrors.service}</p>
            )}
          </div>

          <fieldset className="field severity-fieldset">
            <legend>Severity</legend>
            <div className="severity-choices">
              {SEVERITY_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`severity-option severity-opt-${opt.value.toLowerCase()}${
                    severity === opt.value ? " is-selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="severity"
                    value={opt.value}
                    checked={severity === opt.value}
                    onChange={() => setSeverity(opt.value)}
                  />
                  <span className="severity-option-label">{opt.label}</span>
                  <span className="severity-option-hint">{opt.hint}</span>
                </label>
              ))}
            </div>
            {fieldErrors.severity && (
              <p className="field-error">{fieldErrors.severity}</p>
            )}
          </fieldset>

          <div className="field">
            <div className="label-row">
              <label htmlFor="inc-description">Description</label>
              <span className="char-count">{description.length}/2000</span>
            </div>
            <textarea
              id="inc-description"
              rows={6}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Share impact, affected region/endpoints, observed symptoms, and any immediate mitigation steps."
              required
            />
            {fieldErrors.description && (
              <p className="field-error">{fieldErrors.description}</p>
            )}
          </div>

          <div className="form-actions">
            <Link className="btn btn-secondary" to="/incidents">
              Cancel
            </Link>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Reporting…" : "Report incident"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
