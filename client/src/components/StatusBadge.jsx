export function StatusBadge({ status }) {
  const slug = String(status || "").toLowerCase();
  return (
    <span className={`badge badge-status badge-status-${slug}`}>
      <span className="badge-dot" aria-hidden="true" />
      {status}
    </span>
  );
}

export function SeverityBadge({ severity }) {
  const slug = String(severity || "").toLowerCase();
  return (
    <span className={`badge badge-severity badge-sev-${slug}`}>
      <span className="sev-bars" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      {severity}
    </span>
  );
}

export function RoleBadge({ role, subtle = false }) {
  const slug = String(role || "").toLowerCase();
  return (
    <span className={`role-badge role-${slug}${subtle ? " is-subtle" : ""}`}>
      {role}
    </span>
  );
}
