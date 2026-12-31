const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const Incident = require("../src/models/Incident");
const { signToken } = require("../src/utils/jwt");
require("./setup");

async function createEngineer(name = "Incident Engineer") {
  const user = await User.create({
    name,
    email: `incident-${Date.now()}-${Math.random()}@example.com`,
    passwordHash: "not-used-in-api-tests",
    role: "engineer",
  });
  return { user, token: signToken(user._id.toString()) };
}

describe("incident core API", () => {
  beforeEach(async () => {
    await Incident.deleteMany({});
  });

  afterAll(async () => {
    await Incident.deleteMany({});
    await User.deleteMany({ email: /^incident-/ });
  });

  test("creates a valid incident for an authenticated user", async () => {
    const { token, user } = await createEngineer();
    const response = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Checkout failures",
        service: "payments",
        severity: "SEV1",
        description: "Payment requests are failing.",
      });

    expect(response.status).toBe(201);
    expect(response.body.incident).toMatchObject({
      title: "Checkout failures",
      service: "payments",
      severity: "SEV1",
      status: "Open",
      assignee: null,
    });
    expect(response.body.incident.createdBy.name).toBe(user.name);
  });

  test("rejects invalid and unauthenticated incident creation", async () => {
    const invalid = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${(await createEngineer()).token}`)
      .send({ title: "", service: "", severity: "SEV4", description: "" });

    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("VALIDATION_ERROR");

    const unauthenticated = await request(app)
      .post("/api/incidents")
      .send({
        title: "Valid",
        service: "api",
        severity: "SEV3",
        description: "Valid incident.",
      });
    expect(unauthenticated.status).toBe(401);
  });

  test("lists incidents newest first", async () => {
    const { token } = await createEngineer();
    const oldIncident = await Incident.create({
      title: "Older",
      service: "auth",
      severity: "SEV3",
      description: "Older description",
      createdBy: (await createEngineer("Older Reporter")).user._id,
    });
    oldIncident.createdAt = new Date("2025-01-01T00:00:00.000Z");
    await oldIncident.save();

    const newIncident = await Incident.create({
      title: "Newer",
      service: "payments",
      severity: "SEV1",
      description: "Newer description",
      createdBy: (await createEngineer("Newer Reporter")).user._id,
    });

    const response = await request(app)
      .get("/api/incidents")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.incidents.map(({ title }) => title)).toEqual([
      "Newer",
      "Older",
    ]);
  });

  test("returns incident detail with a populated reporter and assignee", async () => {
    const { token, user } = await createEngineer();
    const incident = await Incident.create({
      title: "API latency",
      service: "api",
      severity: "SEV2",
      description: "API responses are slow.",
      createdBy: user._id,
      assignee: null,
    });

    const response = await request(app)
      .get(`/api/incidents/${incident._id}`)
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.incident.title).toBe("API latency");
    expect(response.body.incident.createdBy.name).toBe(user.name);
    expect(response.body.incident.assignee).toBeNull();
  });

  test("rejects invalid IDs, missing incidents, and unauthenticated detail reads", async () => {
    const { token } = await createEngineer();

    const invalid = await request(app)
      .get("/api/incidents/not-an-id")
      .set("Authorization", `Bearer ${token}`);
    expect(invalid.status).toBe(400);
    expect(invalid.body.error.code).toBe("INVALID_ID");

    const missing = await request(app)
      .get(`/api/incidents/${new mongoose.Types.ObjectId()}`)
      .set("Authorization", `Bearer ${token}`);
    expect(missing.status).toBe(404);

    const incident = await Incident.create({
      title: "Protected",
      service: "api",
      severity: "SEV3",
      description: "Authentication required.",
      createdBy: (await createEngineer()).user._id,
    });
    const unauthenticated = await request(app).get(`/api/incidents/${incident._id}`);
    expect(unauthenticated.status).toBe(401);
  });
});
