import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, fieldErrorsMap } from "../api/client.js";
import Avatar from "../components/Avatar.jsx";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowLeft,
  IconInfo,
  IconShield,
} from "../components/Icons.jsx";
import { SeverityBadge, StatusBadge } from "../components/StatusBadge.jsx";
import { useAuth } from "../context/AuthContext.jsx";

const SEVERITY_OPTIONS = [
  {
    value: "SEV1",
    title: "SEV1 · Critical",
    hint: "Complete outage or severe customer impact",
    icon: IconAlertTriangle,
  },
  {
    value: "SEV2",
    title: "SEV2 · Major",
    hint: "Degraded core functionality or partial outage",
    icon: IconAlertCircle,
  },
  {
    value: "SEV3",
    title: "SEV3 · Minor",
    hint: "Low-impact, localized, or cosmetic issue",
    icon: IconInfo,
  },
];

export default function CreateIncidentPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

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
      .catch(() => {});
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
      window.dispatchEvent(new Event("incidentdesk:updated"));
      navigate(`/incidents/${data.incident.id}`, { replace: true });
    } catch (err) {
      setError(err.message || "Unable to create incident.");
      setFieldErrors(fieldErrorsMap(err.details));
    } finally {
      setSubmitting(false);
    }
  }

  const descRatio = Math.min(100, Math.round((description.length / 2000) * 100));

  return (
    <div className="page-stack">
      <Link className="back-link" to="/incidents">
        <IconArrowLeft size={15} />
        <span>Back to incidents</span>
      </Link>

      <div className="page-head">
        <div>
          <p className="eyebrow">NEW INCIDENT</p>
          <h1>Report an incident</h1>
          <p className="page-subtitle">
            Provide clear context so responders can acknowledge and mitigate quickly.
          </p>
        </div>
      </div>

      <div className="create-grid">
        <section className="card form-card">
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <div className="label-row">
                <label htmlFor="inc-title">Incident title</label>
                <span className="char-count tabular">{title.length}/120</span>
              </div>
              <input
                id="inc-title"
                type="text"
                maxLength={120}
                autoFocus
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
                value={service}
                onChange={(e) => setService(e.target.value)}
                placeholder="Type a service name (e.g., payments, auth, gateway)"
                required
              />
              {knownServices.length > 0 && (
                <div className="service-picks" aria-label="Existing services">
                  {knownServices.slice(0, 8).map((svc) => (
                    <button
                      key={svc}
                      type="button"
                      className={`pick-chip mono${service === svc ? " is-active" : ""}`}
                      onClick={() => setService(svc)}
                    >
                      {svc}
                    </button>
                  ))}
                </div>
              )}
              {fieldErrors.service && (
                <p className="field-error">{fieldErrors.service}</p>
              )}
            </div>

            <fieldset className="field">
              <legend>Severity level</legend>
              <div className="sev-picker">
                {SEVERITY_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = severity === opt.value;
                  return (
                    <label
                      key={opt.value}
                      className={`sev-tile sev-tile-${opt.value.toLowerCase()}${active ? " is-active" : ""}`}
                    >
                      <input
                        type="radio"
                        name="severity"
                        value={opt.value}
                        checked={active}
                        onChange={() => setSeverity(opt.value)}
                      />
                      <span className="sev-tile-head">
                        <Icon size={16} />
                        <strong>{opt.title}</strong>
                      </span>
                      <span className="sev-tile-hint">{opt.hint}</span>
                    </label>
                  );
                })}
              </div>
              {fieldErrors.severity && (
                <p className="field-error">{fieldErrors.severity}</p>
              )}
            </fieldset>

            <div className="field">
              <div className="label-row">
                <label htmlFor="inc-description">Impact &amp; details</label>
                <span className="char-count tabular">{description.length}/2000</span>
              </div>
              <textarea
                id="inc-description"
                rows={7}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && !submitting) {
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
                placeholder="Describe affected users or regions, observed error rates, start time, and any immediate mitigation steps."
                required
              />
              <p className="field-hint">Tip: press Ctrl+Enter (⌘+Enter on Mac) to submit.</p>
              <div className="meter-track" aria-hidden="true">
                <div
                  className="meter-fill"
                  style={{ width: `${descRatio}%` }}
                />
              </div>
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
                {submitting ? "Reporting incident…" : "Report incident"}
              </button>
            </div>
          </form>
        </section>

        <aside className="create-aside">
          <div className="card preview-card">
            <p className="aside-eyebrow">LIVE QUEUE PREVIEW</p>
            <div className={`preview-incident row-sev-${severity.toLowerCase()}`}>
              <div className="kc-top">
                <span className="row-id mono">INC-NEW</span>
                <SeverityBadge severity={severity} />
              </div>
              <p className="preview-inc-title">
                {title.trim() || "Incident title will appear here"}
              </p>
              <div className="kc-tags">
                <span className="service-chip mono">
                  {service.trim() || "service"}
                </span>
                <StatusBadge status="Open" />
              </div>
              <div className="kc-foot">
                <div className="kc-owner">
                  {user && <Avatar name={user.name} size="xs" />}
                  <span>Reported by {user?.name || "you"}</span>
                </div>
                <span className="unassigned-label">Unassigned</span>
              </div>
            </div>
          </div>

          <div className="card aside-note">
            <div className="aside-note-head">
              <IconShield size={16} />
              <h3>What happens next</h3>
            </div>
            <ol className="aside-steps">
              <li>
                Starts in <strong>Open</strong> state with no assignee.
              </li>
              <li>
                An initial <code>created</code> audit entry is recorded automatically.
              </li>
              <li>
                Any engineer or admin can <strong>acknowledge</strong> to take ownership.
              </li>
              <li>
                Only the assignee or an admin can <strong>resolve</strong> the incident.
              </li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
