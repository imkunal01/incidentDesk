function IncidentFilters({ filters, services, onChange, onClear }) {
  return (
    <div className="filter-bar" aria-label="Incident filters">
      <label>
        Status
        <select
          value={filters.status}
          onChange={(event) => onChange("status", event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="Open">Open</option>
          <option value="Acknowledged">Acknowledged</option>
          <option value="Resolved">Resolved</option>
        </select>
      </label>
      <label>
        Severity
        <select
          value={filters.severity}
          onChange={(event) => onChange("severity", event.target.value)}
        >
          <option value="">All severities</option>
          <option value="SEV1">SEV1</option>
          <option value="SEV2">SEV2</option>
          <option value="SEV3">SEV3</option>
        </select>
      </label>
      <label>
        Service
        <select
          value={filters.service}
          onChange={(event) => onChange("service", event.target.value)}
        >
          <option value="">All services</option>
          {services.map((service) => (
            <option key={service} value={service}>
              {service}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="secondary-button" onClick={onClear}>
        Clear filters
      </button>
    </div>
  );
}

export default IncidentFilters;
