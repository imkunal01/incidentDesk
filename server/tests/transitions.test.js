const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const Incident = require("../src/models/Incident");
const { signToken } = require("../src/utils/jwt");
require("./setup");

async function createUser(role = "engineer") {
  const user = await User.create({
    name: `${role} ${Date.now()} ${Math.random()}`,
    email: `incident-transition-${Date.now()}-${Math.random()}@example.com`,
    passwordHash: "not-used-in-api-tests",
    role,
  });
  return { user, token: signToken(user._id.toString()) };
}

async function createIncident(createdBy) {
  return Incident.create({
    title: "Checkout failures",
    service: "payments",
    severity: "SEV1",
    description: "Payment requests are failing.",
    createdBy,
    timeline: [{ action: "created", by: createdBy, at: new Date() }],
  });
}

function auth(token) {
  return { Authorization: `Bearer ${token}` };
}

describe("incident lifecycle API", () => {
  beforeEach(async () => {
    await Incident.deleteMany({});
  });

  afterAll(async () => {
    await Incident.deleteMany({});
    await User.deleteMany({ email: /^incident-transition-/ });
  });

  test("records the full Open to Acknowledged to Resolved lifecycle", async () => {
    const { user, token } = await createUser();
    const created = await request(app)
      .post("/api/incidents")
      .set(auth(token))
      .send({
        title: "Checkout failures",
        service: "payments",
        severity: "SEV1",
        description: "Payment requests are failing.",
      });

    expect(created.status).toBe(201);
    expect(created.body.incident.timeline).toHaveLength(1);
    expect(created.body.incident.timeline[0]).toMatchObject({
      action: "created",
      by: { id: user._id.toString() },
    });

    const acknowledged = await request(app)
      .patch(`/api/incidents/${created.body.incident.id}/acknowledge`)
      .set(auth(token));

    expect(acknowledged.status).toBe(200);
    expect(acknowledged.body.incident).toMatchObject({
      status: "Acknowledged",
      assignee: { id: user._id.toString() },
    });
    expect(acknowledged.body.incident.acknowledgedAt).toBeTruthy();

    const resolved = await request(app)
      .patch(`/api/incidents/${created.body.incident.id}/resolve`)
      .set(auth(token));

    expect(resolved.status).toBe(200);
    expect(resolved.body.incident.status).toBe("Resolved");
    expect(resolved.body.incident.resolvedAt).toBeTruthy();
    expect(resolved.body.incident.timeline.map(({ action }) => action)).toEqual([
      "created",
      "acknowledged",
      "resolved",
    ]);
    expect(
      resolved.body.incident.timeline.every(
        ({ by, at }) => by.id === user._id.toString() && Number.isFinite(Date.parse(at)),
      ),
    ).toBe(true);
  });

  test("rejects skipped, repeated, and out-of-order transitions", async () => {
    const { token } = await createUser();
    const incident = await createIncident((await createUser()).user._id);

    const skip = await request(app)
      .patch(`/api/incidents/${incident._id}/resolve`)
      .set(auth(token));
    expect(skip.status).toBe(409);

    const acknowledged = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .set(auth(token));
    expect(acknowledged.status).toBe(200);

    const acknowledgeAgain = await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .set(auth(token));
    expect(acknowledgeAgain.status).toBe(409);

    const resolved = await request(app)
      .patch(`/api/incidents/${incident._id}/resolve`)
      .set(auth(token));
    expect(resolved.status).toBe(200);

    const resolveAgain = await request(app)
      .patch(`/api/incidents/${incident._id}/resolve`)
      .set(auth(token));
    expect(resolveAgain.status).toBe(409);
  });

  test("restricts engineers to resolving incidents assigned to themselves", async () => {
    const { user: assignedEngineer, token: assignedToken } = await createUser();
    const { token: otherToken } = await createUser();
    const incident = await createIncident(assignedEngineer._id);
    await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .set(auth(assignedToken));

    const forbidden = await request(app)
      .patch(`/api/incidents/${incident._id}/resolve`)
      .set(auth(otherToken));
    expect(forbidden.status).toBe(403);

    const { token: adminToken } = await createUser("admin");
    const adminResolved = await request(app)
      .patch(`/api/incidents/${incident._id}/resolve`)
      .set(auth(adminToken));
    expect(adminResolved.status).toBe(200);
    expect(adminResolved.body.incident.status).toBe("Resolved");
  });

  test("allows admins to reassign acknowledged incidents and rejects invalid targets", async () => {
    const { user: adminUser, token: adminToken } = await createUser("admin");
    const { user: firstAssignee } = await createUser();
    const { user: secondAssignee } = await createUser();
    const incident = await createIncident(firstAssignee._id);
    await request(app)
      .patch(`/api/incidents/${incident._id}/acknowledge`)
      .set(auth(adminToken));

    const assigned = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: firstAssignee._id.toString() });
    expect(assigned.status).toBe(200);
    expect(assigned.body.incident.assignee.id).toBe(firstAssignee._id.toString());

    const reassigned = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: secondAssignee._id.toString() });
    expect(reassigned.status).toBe(200);
    expect(reassigned.body.incident.assignee.id).toBe(secondAssignee._id.toString());
    expect(reassigned.body.incident.timeline.at(-1)).toMatchObject({
      action: "reassigned",
      by: { id: adminUser._id.toString() },
    });

    const invalidTarget = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: "not-an-id" });
    expect(invalidTarget.status).toBe(400);

    const missingTarget = await request(app)
      .patch(`/api/incidents/${incident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: new mongoose.Types.ObjectId().toString() });
    expect(missingTarget.status).toBe(404);
  });

  test("only admins may list users or assign incidents, and assignment requires acknowledged state", async () => {
    const { token: engineerToken } = await createUser();
    const { token: adminToken } = await createUser("admin");
    const openIncident = await createIncident((await createUser()).user._id);

    const usersForbidden = await request(app)
      .get("/api/users")
      .set(auth(engineerToken));
    expect(usersForbidden.status).toBe(403);

    const assignForbidden = await request(app)
      .patch(`/api/incidents/${openIncident._id}/assign`)
      .set(auth(engineerToken))
      .send({ assigneeId: new mongoose.Types.ObjectId().toString() });
    expect(assignForbidden.status).toBe(403);

    const assignOpen = await request(app)
      .patch(`/api/incidents/${openIncident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: (await createUser()).user._id.toString() });
    expect(assignOpen.status).toBe(409);

    const acknowledgedIncident = await createIncident((await createUser()).user._id);
    await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/acknowledge`)
      .set(auth(adminToken));
    await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/resolve`)
      .set(auth(adminToken));

    const assignResolved = await request(app)
      .patch(`/api/incidents/${acknowledgedIncident._id}/assign`)
      .set(auth(adminToken))
      .send({ assigneeId: (await createUser()).user._id.toString() });
    expect(assignResolved.status).toBe(409);

    const users = await request(app).get("/api/users").set(auth(adminToken));
    expect(users.status).toBe(200);
    expect(users.body.users.every(({ id, name, email, role }) =>
      id && name && email && ["engineer", "admin"].includes(role),
    )).toBe(true);
    expect(users.body.users[0]).not.toHaveProperty("passwordHash");
  });

  test("allows only one concurrent acknowledgement and appends its timeline entry once", async () => {
    const { token } = await createUser();
    const incident = await createIncident((await createUser()).user._id);

    const responses = await Promise.all([
      request(app)
        .patch(`/api/incidents/${incident._id}/acknowledge`)
        .set(auth(token)),
      request(app)
        .patch(`/api/incidents/${incident._id}/acknowledge`)
        .set(auth(token)),
    ]);

    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    const stored = await Incident.findById(incident._id);
    expect(stored.timeline.map(({ action }) => action)).toEqual([
      "created",
      "acknowledged",
    ]);
  });
});
