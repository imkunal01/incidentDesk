import { useEffect, useState } from "react";

function App() {
  const [health, setHealth] = useState({ state: "checking" });
  const apiUrl = import.meta.env.VITE_API_URL;

  useEffect(() => {
    if (!apiUrl) {
      setHealth({ state: "error", message: "VITE_API_URL is not configured." });
      return undefined;
    }

    const controller = new AbortController();

    fetch(`${apiUrl.replace(/\/$/, "")}/health`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok && !data.services) {
          throw new Error(`Health request failed with status ${response.status}.`);
        }
        return data;
      })
      .then((data) => setHealth({ state: "ready", data }))
      .catch((error) => {
        if (error.name !== "AbortError") {
          setHealth({ state: "error", message: error.message });
        }
      });

    return () => controller.abort();
  }, [apiUrl]);

  return (
    <main className="health-card">
      <p className="eyebrow">Incident management</p>
      <h1>IncidentDesk</h1>
      <h2>Service health</h2>
      {health.state === "checking" && <p>Checking API status…</p>}
      {health.state === "ready" && (
        <dl>
          <div>
            <dt>Overall</dt>
            <dd>{health.data.status}</dd>
          </div>
          {Object.entries(health.data.services).map(([service, status]) => (
            <div key={service}>
              <dt>{service === "mongodb" ? "MongoDB" : service.toUpperCase()}</dt>
              <dd>{status}</dd>
            </div>
          ))}
        </dl>
      )}
      {health.state === "error" && (
        <p role="alert" className="error">
          {health.message}
        </p>
      )}
    </main>
  );
}

export default App;
