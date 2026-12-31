const request = require("supertest");
const app = require("../src/app");
const Incident = require("../src/models/Incident");
const User = require("../src/models/User");
const { signToken } = require("../src/utils/jwt");
require("./setup");

describe("incident filters and dashboard stats", () => {
  let token;
  let user;

  beforeAll(async () => {
    user = await User.create({
      name: "Stats Engineer",
      email: `stats-${Date.now()}@example.com`,
      passwordHash: "not-used-in-api-tests",
      role: "engineer",
    });
    token = signToken(user._id.toString());
  });

  beforeEach(async () => {
    await Incident.deleteMany({});
  });

  afterAll(async () => {
    await Incident.deleteMany({});
    await User.deleteOne({ _id: user._id });
  });

  async function createIncident({
    title,
    service = "payments",
    severity = "SEV2",
    status = "Open",
    createdAt = new Date(),
    resolvedAt = null,
  }) {
    return Incident.create({
      title,
      service,
      severity,
      description: `${title} description`,
      status,
      createdBy: user._id,
      createdAt,
      resolvedAt,
    });
  }

  function auth(requestBuilder) {
    return requestBuilder.set("Authorization", `Bearer ${token}`);
  }

  test("returns strict open severity counts, status totals, MTTR, and sorted services", async () => {
    const createdAt = new Date("2026-01-01T00:00:00.000Z");
    await createIncident({ title: "Open SEV1", severity: "SEV1" });
    await createIncident({ title: "Open SEV2", severity: "SEV2", service: "auth" });
    await createIncident({ title: "Acknowledged", status: "Acknowledged", severity: "SEV1" });
    await createIncident({
      title: "Resolved",
      status: "Resolved",
      severity: "SEV3",
      createdAt,
      resolvedAt: new Date(createdAt.getTime() + 5000),
    });

    const response = await auth(request(app).get("/api/stats"));

    expect(response.status).toBe(200);
    expect(response.body.stats).toEqual({
      openBySeverity: { SEV1: 1, SEV2: 1, SEV3: 0 },
      totalOpen: 2,
      totalAcknowledged: 1,
      totalResolved: 1,
      resolvedCount: 1,
      avgTimeToResolveMs: 5000,
      services: ["auth", "payments"],
    });
  });

  test("returns null MTTR when no incidents are resolved", async () => {
    await createIncident({ title: "Still open" });

    const response = await auth(request(app).get("/api/stats"));

    expect(response.status).toBe(200);
    expect(response.body.stats.resolvedCount).toBe(0);
    expect(response.body.stats.avgTimeToResolveMs).toBeNull();
  });

  test("scopes stats by severity and service but preserves available services", async () => {
    await createIncident({ title: "Target", severity: "SEV1", service: "payments" });
    await createIncident({ title: "Other severity", severity: "SEV2", service: "payments" });
    await createIncident({ title: "Other service", severity: "SEV1", service: "auth" });

    const response = await auth(
      request(app).get("/api/stats?severity=SEV1&service=payments"),
    );

    expect(response.status).toBe(200);
    expect(response.body.stats.openBySeverity).toEqual({
      SEV1: 1,
      SEV2: 0,
      SEV3: 0,
    });
    expect(response.body.stats.totalOpen).toBe(1);
    expect(response.body.stats.services).toEqual(["auth", "payments"]);
  });

  test("filters incidents by status, severity, and service together", async () => {
    await createIncident({ title: "Match", severity: "SEV1", service: "payments" });
    await createIncident({ title: "Wrong severity", severity: "SEV2", service: "payments" });
    await createIncident({ title: "Wrong service", severity: "SEV1", service: "auth" });
    await createIncident({
      title: "Wrong status",
      severity: "SEV1",
      service: "payments",
      status: "Acknowledged",
    });

    const response = await auth(
      request(app).get("/api/incidents?status=Open&severity=SEV1&service=payments"),
    );

    expect(response.status).toBe(200);
    expect(response.body.incidents.map(({ title }) => title)).toEqual(["Match"]);
  });

  test.each([
    ["/api/incidents?status=Closed", "status"],
    ["/api/incidents?severity=SEV4", "severity"],
    ["/api/incidents?service=", "service"],
    ["/api/incidents?status=Open&status=Resolved", "status"],
    ["/api/stats?severity=SEV4", "severity"],
    ["/api/stats?service=payments&status=Open", "status"],
  ])("rejects invalid filters in %s", async (path, field) => {
    const response = await auth(request(app).get(path));

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  test("requires authentication for stats", async () => {
    const response = await request(app).get("/api/stats");

    expect(response.status).toBe(401);
  });
});
