const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const Incident = require("../src/models/Incident");
const User = require("../src/models/User");
const { createTestUser } = require("./helpers");
const { clearCollections } = require("./setup");

describe("Incidents core API (/api/incidents)", () => {
  let engineer;

  beforeEach(async () => {
    await clearCollections(Incident, User);
    engineer = await createTestUser({
      name: "Alice",
      email: "alice@example.com",
      role: "engineer",
    });
  });

  test("requires authentication on create, list, and detail routes", async () => {
    const validId = new mongoose.Types.ObjectId().toString();
    const createRes = await request(app).post("/api/incidents").send({});
    const listRes = await request(app).get("/api/incidents");
    const getRes = await request(app).get(`/api/incidents/${validId}`);

    expect(createRes.status).toBe(401);
    expect(listRes.status).toBe(401);
    expect(getRes.status).toBe(401);
  });

  test("POST /api/incidents creates an Open unassigned incident with created timeline entry", async () => {
    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${engineer.token}`)
      .send({
        title: "  Checkout latency spike  ",
        service: "  payments ",
        severity: "SEV1",
        description: "P99 latency exceeded 4s in us-east.",
        status: "Resolved",
        assignee: engineer.user._id.toString(),
      });

    expect(res.status).toBe(201);
    const { incident } = res.body;
    expect(incident).toMatchObject({
      title: "Checkout latency spike",
      service: "payments",
      severity: "SEV1",
      description: "P99 latency exceeded 4s in us-east.",
      status: "Open",
      assignee: null,
      acknowledgedAt: null,
      resolvedAt: null,
    });
    expect(incident.createdBy).toMatchObject({
      id: engineer.user._id.toString(),
      name: "Alice",
      email: "alice@example.com",
      role: "engineer",
    });
    expect(incident.timeline).toHaveLength(1);
    expect(incident.timeline[0].action).toBe("created");
    expect(incident.timeline[0].by.id).toBe(engineer.user._id.toString());
    expect(incident.timeline[0].at).toBeDefined();
  });

  test("POST /api/incidents rejects invalid input with 400", async () => {
    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${engineer.token}`)
      .send({
        title: "",
        service: "payments",
        severity: "SEV9",
        description: "   ",
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details.map((d) => d.field).sort()).toEqual([
      "description",
      "severity",
      "title",
    ]);
  });

  test("GET /api/incidents returns incidents newest first", async () => {
    const first = await Incident.create({
      title: "First incident",
      service: "auth",
      severity: "SEV3",
      description: "Older issue",
      createdBy: engineer.user._id,
      createdAt: new Date("2026-12-01T10:00:00Z"),
      updatedAt: new Date("2026-12-01T10:00:00Z"),
    });
    const second = await Incident.create({
      title: "Second incident",
      service: "payments",
      severity: "SEV1",
      description: "Newer issue",
      createdBy: engineer.user._id,
      createdAt: new Date("2026-12-02T10:00:00Z"),
      updatedAt: new Date("2026-12-02T10:00:00Z"),
    });

    const res = await request(app)
      .get("/api/incidents")
      .set("Authorization", `Bearer ${engineer.token}`);

    expect(res.status).toBe(200);
    expect(res.body.incidents.map((i) => i.id)).toEqual([
      second._id.toString(),
      first._id.toString(),
    ]);
    expect(res.body.incidents[0].createdBy.name).toBe("Alice");
  });

  test("GET /api/incidents/:id returns incident, 400 on invalid ID, and 404 on missing ID", async () => {
    const created = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${engineer.token}`)
      .send({
        title: "Database pool saturation",
        service: "billing",
        severity: "SEV2",
        description: "Connections maxed out.",
      });
    const id = created.body.incident.id;

    const found = await request(app)
      .get(`/api/incidents/${id}`)
      .set("Authorization", `Bearer ${engineer.token}`);
    expect(found.status).toBe(200);
    expect(found.body.incident.id).toBe(id);

    const invalid = await request(app)
      .get("/api/incidents/not-an-id-12")
      .set("Authorization", `Bearer ${engineer.token}`);
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("INVALID_ID");

    const missingId = new mongoose.Types.ObjectId().toString();
    const missing = await request(app)
      .get(`/api/incidents/${missingId}`)
      .set("Authorization", `Bearer ${engineer.token}`);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe("NOT_FOUND");
  });
});
