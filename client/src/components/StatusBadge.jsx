export function StatusBadge({ status }) {
  const slug = String(status || "").toLowerCase();
  return (
    <span className={`pill status-pill status-${slug}`}>
      <span className="pill-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const slug = String(severity || "").toLowerCase();
  return (
    <span className={`pill severity-pill severity-${slug}`}>
      {severity}
    </span>
  );
}

export function RoleBadge({ role }) {
  const slug = String(role || "").toLowerCase();
  return (
    <span className={`role-chip role-${slug}`}>
      {role}
    </span>
  );
}
