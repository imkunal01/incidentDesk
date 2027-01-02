function serializeUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function serializeUserSummary(user) {
  if (!user) {
    return null;
  }
  if (typeof user === "object" && user._id && user.name !== undefined) {
    return {
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }
  return { id: String(user._id || user) };
}

function serializeIncident(incident) {
  return {
    id: String(incident._id),
    title: incident.title,
    service: incident.service,
    severity: incident.severity,
    description: incident.description,
    status: incident.status,
    createdBy: serializeUserSummary(incident.createdBy),
    assignee: serializeUserSummary(incident.assignee),
    acknowledgedAt: incident.acknowledgedAt || null,
    resolvedAt: incident.resolvedAt || null,
    timeline: Array.isArray(incident.timeline)
      ? incident.timeline.map((entry) => ({
          id: String(entry._id),
          action: entry.action,
          by: serializeUserSummary(entry.by),
          at: entry.at,
        }))
      : [],
    createdAt: incident.createdAt,
    updatedAt: incident.updatedAt,
  };
}

module.exports = {
  serializeUser,
  serializeUserSummary,
  serializeIncident,
};
