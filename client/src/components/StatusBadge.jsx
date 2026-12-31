function StatusBadge({ severity, status }) {
  const label = severity || status;
  const kind = severity ? `severity-${severity.toLowerCase()}` : `status-${status.toLowerCase()}`;

  return <span className={`badge ${kind}`}>{label}</span>;
}

export default StatusBadge;
