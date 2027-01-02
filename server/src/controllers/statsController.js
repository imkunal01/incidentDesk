const Incident = require("../models/Incident");
const asyncHandler = require("../utils/asyncHandler");
const { validateIncidentFilters } = require("../utils/validate");

const getStats = asyncHandler(async (req, res) => {
  const match = validateIncidentFilters(req.query, { allowStatus: false });

  const [aggregated] = await Incident.aggregate([
    { $match: match },
    {
      $facet: {
        openBySeverity: [
          { $match: { status: "Open" } },
          { $group: { _id: "$severity", count: { $sum: 1 } } },
        ],
        statusCounts: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        resolution: [
          { $match: { status: "Resolved", resolvedAt: { $ne: null } } },
          {
            $project: {
              durationMs: { $subtract: ["$resolvedAt", "$createdAt"] },
            },
          },
          {
            $group: {
              _id: null,
              resolvedCount: { $sum: 1 },
              avgTimeToResolveMs: { $avg: "$durationMs" },
            },
          },
        ],
      },
    },
  ]);

  const openBySeverity = { SEV1: 0, SEV2: 0, SEV3: 0 };
  for (const row of aggregated.openBySeverity) {
    if (Object.prototype.hasOwnProperty.call(openBySeverity, row._id)) {
      openBySeverity[row._id] = row.count;
    }
  }

  let totalOpen = 0;
  let totalAcknowledged = 0;
  let totalResolved = 0;
  for (const row of aggregated.statusCounts) {
    if (row._id === "Open") totalOpen = row.count;
    else if (row._id === "Acknowledged") totalAcknowledged = row.count;
    else if (row._id === "Resolved") totalResolved = row.count;
  }

  const resolutionRow = aggregated.resolution[0];
  const resolvedCount = resolutionRow ? resolutionRow.resolvedCount : 0;
  const avgTimeToResolveMs =
    resolutionRow && resolutionRow.avgTimeToResolveMs !== null
      ? Math.round(resolutionRow.avgTimeToResolveMs)
      : null;

  const distinctServices = await Incident.distinct("service");
  const services = distinctServices.sort((a, b) => a.localeCompare(b));

  res.status(200).json({
    stats: {
      openBySeverity,
      totalOpen,
      totalAcknowledged,
      totalResolved,
      resolvedCount,
      avgTimeToResolveMs,
      services,
    },
  });
});

module.exports = { getStats };
