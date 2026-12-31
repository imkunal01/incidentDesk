import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiRequest } from "../api/client.js";
import Layout from "../components/Layout.jsx";

function CreateIncidentPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    service: "",
    severity: "SEV2",
    description: "",
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);
    try {
      const { incident } = await apiRequest("/incidents", {
        method: "POST",
        body: form,
      });
      navigate(`/incidents/${incident.id}`);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Layout>
      <section className="content-card">
        <p className="eyebrow">New incident</p>
        <h1>Create incident</h1>
        <form onSubmit={submit}>
          <label>
            Title
            <input name="title" value={form.title} onChange={updateField} required />
          </label>
          <label>
            Service
            <input name="service" value={form.service} onChange={updateField} required />
          </label>
          <label>
            Severity
            <select name="severity" value={form.severity} onChange={updateField}>
              <option value="SEV1">SEV1</option>
              <option value="SEV2">SEV2</option>
              <option value="SEV3">SEV3</option>
            </select>
          </label>
          <label>
            Description
            <textarea
              name="description"
              value={form.description}
              onChange={updateField}
              required
              rows="6"
            />
          </label>
          {error && <p className="error">{error}</p>}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating..." : "Create incident"}
          </button>
        </form>
      </section>
    </Layout>
  );
}

export default CreateIncidentPage;
