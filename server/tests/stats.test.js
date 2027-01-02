const request = require("supertest");
const app = require("../src/app");
const Incident = require("../src/models/Incident");
const User = require("../src/models/User");
const { createTestUser } = require("./helpers");
const { clearCollections } = require("./setup");

describe("Dashboard stats and incident filtering", () => {
  let engineer;

  beforeEach(async () => {
    await clearCollections(Incident, User);
    engineer = await createTestUser({
      name: "Alice",
      email: "alice@example.com",
      role: "engineer",
    });
  });

  test("GET /api/stats requires authentication", async () => {
    const res = await request(app).get("/api/stats");
    expect(res.status).toBe(401);
  });

  test("returns zero counts and null avgTimeToResolveMs when no incidents exist", async () => {
    const res = await request(app)
      .get("/api/stats")
      .set("Authorization", `Bearer ${engineer.token}`);

    expect(res.status).toBe(200);
    expect(res.body.stats).toEqual({
      openBySeverity: { SEV1: 0, SEV2: 0, SEV3: 0 },
      totalOpen: 0,
      totalAcknowledged: 0,
      totalResolved: 0,
      resolvedCount: 0,
      avgTimeToResolveMs: null,
      services: [],
    });
  });

  test("calculates openBySeverity strictly for Open incidents and computes exact MTTR", async () => {
    const base = new Date("2026-12-10T00:00:00.000Z").getTime();

    await Incident.insertMany([
      {
        title: "Open SEV1 payments",
        service: "payments",
        severity: "SEV1",
        description: "desc",
        status: "Open",
        createdBy: engineer.user._id,
        createdAt: new Date(base),
        updatedAt: new Date(base),
      },
      {
        title: "Open SEV1 auth",
        service: "auth",
        severity: "SEV1",
        description: "desc",
        status: "Open",
        createdBy: engineer.user._id,
        createdAt: new Date(base),
        updatedAt: new Date(base),
      },
      {
        title: "Open SEV2 payments",
        service: "payments",
        severity: "SEV2",
        description: "desc",
        status: "Open",
        createdBy: engineer.user._id,
        createdAt: new Date(base),
        updatedAt: new Date(base),
      },
      {
        title: "Ack SEV1 payments",
        service: "payments",
        severity: "SEV1",
        description: "desc",
        status: "Acknowledged",
        assignee: engineer.user._id,
        acknowledgedAt: new Date(base + 10_000),
        createdBy: engineer.user._id,
        createdAt: new Date(base),
        updatedAt: new Date(base + 10_000),
      },
      {
        title: "Resolved SEV1 payments (60s)",
        service: "payments",
        severity: "SEV1",
        description: "desc",
        status: "Resolved",
        assignee: engineer.user._id,
        acknowledgedAt: new Date(base + 10_000),
        resolvedAt: new Date(base + 60_000),
        createdBy: engineer.user._id,
        createdAt: new Date(base),
        updatedAt: new Date(base + 60_000),
      },
      {
        title: "Resolved SEV3 auth (120s)",
        service: "auth",
        severity: "SEV3",
        description: "desc",
        status: "Resolved",
        assignee: engineer.user._id,
        acknowledgedAt: new Date(base + 20_000),
        resolvedAt: new Date(base + 120_000),
        createdBy: engineer.user._id,
        createdAt: new Date(base),
        updatedAt: new Date(base + 120_000),
      },
    ]);

    const allStats = await request(app)
      .get("/api/stats")
      .set("Authorization", `Bearer ${engineer.token}`);

    expect(allStats.status).toBe(200);
    expect(allStats.body.stats).toEqual({
      openBySeverity: { SEV1: 2, SEV2: 1, SEV3: 0 },
      totalOpen: 3,
      totalAcknowledged: 1,
      totalResolved: 2,
      resolvedCount: 2,
      avgTimeToResolveMs: 90_000,
      services: ["auth", "payments"],
    });

    const filteredStats = await request(app)
      .get("/api/stats?service=payments&severity=SEV1")
      .set("Authorization", `Bearer ${engineer.token}`);

    expect(filteredStats.status).toBe(200);
    expect(filteredStats.body.stats).toEqual({
      openBySeverity: { SEV1: 1, SEV2: 0, SEV3: 0 },
      totalOpen: 1,
      totalAcknowledged: 1,
      totalResolved: 1,
      resolvedCount: 1,
      avgTimeToResolveMs: 60_000,
      services: ["auth", "payments"],
    });

    const filteredList = await request(app)
      .get("/api/incidents?status=Open&severity=SEV1&service=payments")
      .set("Authorization", `Bearer ${engineer.token}`);

    expect(filteredList.status).toBe(200);
    expect(filteredList.body.incidents).toHaveLength(1);
    expect(filteredList.body.incidents[0].title).toBe("Open SEV1 payments");
  });

  test("returns 400 on invalid filters and blocks object/array query injection", async () => {
    const badStatus = await request(app)
      .get("/api/incidents?status=Closed")
      .set("Authorization", `Bearer ${engineer.token}`);
    expect(badStatus.status).toBe(400);
    expect(badStatus.body.error.code).toBe("VALIDATION_ERROR");

    const badSeverity = await request(app)
      .get("/api/stats?severity=SEV9")
      .set("Authorization", `Bearer ${engineer.token}`);
    expect(badSeverity.status).toBe(400);
    expect(badSeverity.body.error.code).toBe("VALIDATION_ERROR");

    const arrayInjection = await request(app)
      .get("/api/incidents?severity[]=SEV1")
      .set("Authorization", `Bearer ${engineer.token}`);
    expect(arrayInjection.status).toBe(400);

    const objInjection = await request(app)
      .get("/api/stats?service[$ne]=payments")
      .set("Authorization", `Bearer ${engineer.token}`);
    expect(objInjection.status).toBe(400);
  });
});
