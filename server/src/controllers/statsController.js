const asyncHandler = require("../utils/asyncHandler");
const Incident = require("../models/Incident");
const { validateIncidentFilters } = require("../utils/validate");

const SEVERITIES = ["SEV1", "SEV2", "SEV3"];

const getStats = asyncHandler(async (req, res) => {
  const filters = validateIncidentFilters(req.query, ["severity", "service"]);
  const [result] = await Incident.aggregate([
    { $match: filters },
    {
      $facet: {
        openBySeverity: [
          { $match: { status: "Open" } },
          { $group: { _id: "$severity", count: { $sum: 1 } } },
        ],
        statusCounts: [
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ],
        resolved: [
          { $match: { status: "Resolved" } },
          {
            $group: {
              _id: null,
              resolvedCount: { $sum: 1 },
              avgTimeToResolveMs: {
                $avg: { $subtract: ["$resolvedAt", "$createdAt"] },
              },
            },
          },
        ],
      },
    },
  ]);
  const countsByStatus = Object.fromEntries(
    result.statusCounts.map(({ _id, count }) => [_id, count]),
  );
  const resolved = result.resolved[0];
  const openBySeverity = Object.fromEntries(SEVERITIES.map((severity) => [severity, 0]));
  for (const { _id, count } of result.openBySeverity) {
    openBySeverity[_id] = count;
  }

  const services = await Incident.distinct("service");
  services.sort((a, b) => a.localeCompare(b));

  res.json({
    stats: {
      openBySeverity,
      totalOpen: countsByStatus.Open || 0,
      totalAcknowledged: countsByStatus.Acknowledged || 0,
      totalResolved: countsByStatus.Resolved || 0,
      resolvedCount: resolved?.resolvedCount || 0,
      avgTimeToResolveMs: resolved?.avgTimeToResolveMs ?? null,
      services,
    },
  });
});

module.exports = { getStats };
