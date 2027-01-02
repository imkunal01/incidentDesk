const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const Incident = require("../src/models/Incident");
const User = require("../src/models/User");
const { createTestUser } = require("./helpers");
const { clearCollections } = require("./setup");

describe("Incident transitions, reassignment, users & timeline", () => {
  let eng1;
  let eng2;
  let admin;

  beforeEach(async () => {
    await clearCollections(Incident, User);
    eng1 = await createTestUser({
      name: "Alice Eng",
      email: "alice@example.com",
      role: "engineer",
    });
    eng2 = await createTestUser({
      name: "Bob Eng",
      email: "bob@example.com",
      role: "engineer",
    });
    admin = await createTestUser({
      name: "Dana Admin",
      email: "admin@example.com",
      role: "admin",
    });
  });

  async function createIncident(token = eng1.token) {
    const res = await request(app)
      .post("/api/incidents")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "API error rate elevated",
        service: "gateway",
        severity: "SEV1",
        description: "5xx rate climbed above 5%.",
      });
    return res.body.incident;
  }

  test("supports valid Open -> Acknowledged -> Resolved flow with accurate timeline", async () => {
    const created = await createIncident(eng1.token);

    const ackRes = await request(app)
      .patch(`/api/incidents/${created.id}/acknowledge`)
      .set("Authorization", `Bearer ${eng1.token}`);
    expect(ackRes.status).toBe(200);
    expect(ackRes.body.incident.status).toBe("Acknowledged");
    expect(ackRes.body.incident.assignee.id).toBe(eng1.user._id.toString());
    expect(ackRes.body.incident.acknowledgedAt).not.toBeNull();

    const resolveRes = await request(app)
      .patch(`/api/incidents/${created.id}/resolve`)
      .set("Authorization", `Bearer ${eng1.token}`);
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.incident.status).toBe("Resolved");
    expect(resolveRes.body.incident.resolvedAt).not.toBeNull();

    const { timeline } = resolveRes.body.incident;
    expect(timeline.map((e) => e.action)).toEqual([
      "created",
      "acknowledged",
      "resolved",
    ]);
    expect(timeline[0].by.id).toBe(eng1.user._id.toString());
    expect(timeline[1].by.id).toBe(eng1.user._id.toString());
    expect(timeline[2].by.id).toBe(eng1.user._id.toString());
    expect(new Date(timeline[1].at).getTime()).toBeGreaterThanOrEqual(
      new Date(timeline[0].at).getTime(),
    );
    expect(new Date(timeline[2].at).getTime()).toBeGreaterThanOrEqual(
      new Date(timeline[1].at).getTime(),
    );
  });

  test("rejects skipping Acknowledged, re-acknowledging, and re-resolving with 409", async () => {
    const created = await createIncident(eng1.token);

    const skipResolve = await request(app)
      .patch(`/api/incidents/${created.id}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(skipResolve.status).toBe(409);

    const ack1 = await request(app)
      .patch(`/api/incidents/${created.id}/acknowledge`)
      .set("Authorization", `Bearer ${eng1.token}`);
    expect(ack1.status).toBe(200);

    const ack2 = await request(app)
      .patch(`/api/incidents/${created.id}/acknowledge`)
      .set("Authorization", `Bearer ${eng2.token}`);
    expect(ack2.status).toBe(409);

    const res1 = await request(app)
      .patch(`/api/incidents/${created.id}/resolve`)
      .set("Authorization", `Bearer ${eng1.token}`);
    expect(res1.status).toBe(200);

    const res2 = await request(app)
      .patch(`/api/incidents/${created.id}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(res2.status).toBe(409);

    const ackAfterResolve = await request(app)
      .patch(`/api/incidents/${created.id}/acknowledge`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(ackAfterResolve.status).toBe(409);
  });

  test("engineer cannot resolve another user's incident (403); admin can resolve any Acknowledged incident", async () => {
    const inc1 = await createIncident(eng1.token);
    await request(app)
      .patch(`/api/incidents/${inc1.id}/acknowledge`)
      .set("Authorization", `Bearer ${eng1.token}`);

    const forbidden = await request(app)
      .patch(`/api/incidents/${inc1.id}/resolve`)
      .set("Authorization", `Bearer ${eng2.token}`);
    expect(forbidden.status).toBe(403);

    const adminResolved = await request(app)
      .patch(`/api/incidents/${inc1.id}/resolve`)
      .set("Authorization", `Bearer ${admin.token}`);
    expect(adminResolved.status).toBe(200);
    expect(adminResolved.body.incident.status).toBe("Resolved");
    expect(adminResolved.body.incident.timeline.at(-1)).toMatchObject({
      action: "resolved",
      by: { id: admin.user._id.toString() },
    });
  });

  test("admin reassigns Acknowledged incident; rejects Open/Resolved (409) and invalid/missing user (400/404)", async () => {
    const created = await createIncident(eng1.token);

    const assignOpen = await request(app)
      .patch(`/api/incidents/${created.id}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ assigneeId: eng2.user._id.toString() });
    expect(assignOpen.status).toBe(409);

    await request(app)
      .patch(`/api/incidents/${created.id}/acknowledge`)
      .set("Authorization", `Bearer ${eng1.token}`);

    const badUserId = await request(app)
      .patch(`/api/incidents/${created.id}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ assigneeId: "invalid-id" });
    expect(badUserId.status).toBe(400);

    const missingUser = await request(app)
      .patch(`/api/incidents/${created.id}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ assigneeId: new mongoose.Types.ObjectId().toString() });
    expect(missingUser.status).toBe(404);

    const reassigned = await request(app)
      .patch(`/api/incidents/${created.id}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ assigneeId: eng2.user._id.toString() });
    expect(reassigned.status).toBe(200);
    expect(reassigned.body.incident.assignee.id).toBe(eng2.user._id.toString());
    expect(reassigned.body.incident.timeline.map((e) => e.action)).toEqual([
      "created",
      "acknowledged",
      "reassigned",
    ]);
    expect(reassigned.body.incident.timeline[2].by.id).toBe(
      admin.user._id.toString(),
    );

    const oldOwnerResolve = await request(app)
      .patch(`/api/incidents/${created.id}/resolve`)
      .set("Authorization", `Bearer ${eng1.token}`);
    expect(oldOwnerResolve.status).toBe(403);

    const newOwnerResolve = await request(app)
      .patch(`/api/incidents/${created.id}/resolve`)
      .set("Authorization", `Bearer ${eng2.token}`);
    expect(newOwnerResolve.status).toBe(200);

    const assignResolved = await request(app)
      .patch(`/api/incidents/${created.id}/assign`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ assigneeId: eng1.user._id.toString() });
    expect(assignResolved.status).toBe(409);
  });

  test("engineer is blocked from PATCH /assign and GET /api/users (403); admin lists all users", async () => {
    const created = await createIncident(eng1.token);
    await request(app)
      .patch(`/api/incidents/${created.id}/acknowledge`)
      .set("Authorization", `Bearer ${eng1.token}`);

    const engAssign = await request(app)
      .patch(`/api/incidents/${created.id}/assign`)
      .set("Authorization", `Bearer ${eng1.token}`)
      .send({ assigneeId: eng2.user._id.toString() });
    expect(engAssign.status).toBe(403);

    const engUsers = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${eng1.token}`);
    expect(engUsers.status).toBe(403);

    const adminUsers = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${admin.token}`);
    expect(adminUsers.status).toBe(200);
    expect(adminUsers.body.users).toHaveLength(3);
    expect(adminUsers.body.users.map((u) => u.email).sort()).toEqual([
      "admin@example.com",
      "alice@example.com",
      "bob@example.com",
    ]);
    for (const user of adminUsers.body.users) {
      expect(user.passwordHash).toBeUndefined();
    }
  });

  test("concurrent acknowledge and resolve requests allow only one atomic winner with no duplicate timeline entries", async () => {
    const created = await createIncident(eng1.token);

    const ackResults = await Promise.all([
      request(app)
        .patch(`/api/incidents/${created.id}/acknowledge`)
        .set("Authorization", `Bearer ${eng1.token}`),
      request(app)
        .patch(`/api/incidents/${created.id}/acknowledge`)
        .set("Authorization", `Bearer ${eng2.token}`),
      request(app)
        .patch(`/api/incidents/${created.id}/acknowledge`)
        .set("Authorization", `Bearer ${admin.token}`),
    ]);

    const ackStatuses = ackResults.map((r) => r.status).sort();
    expect(ackStatuses).toEqual([200, 409, 409]);

    const ackWinner = ackResults.find((r) => r.status === 200);
    const winningAssigneeId = ackWinner.body.incident.assignee.id;
    const winnerToken =
      winningAssigneeId === eng1.user._id.toString()
        ? eng1.token
        : winningAssigneeId === eng2.user._id.toString()
          ? eng2.token
          : admin.token;

    const resolveResults = await Promise.all([
      request(app)
        .patch(`/api/incidents/${created.id}/resolve`)
        .set("Authorization", `Bearer ${winnerToken}`),
      request(app)
        .patch(`/api/incidents/${created.id}/resolve`)
        .set("Authorization", `Bearer ${admin.token}`),
    ]);

    expect(resolveResults.map((r) => r.status).sort()).toEqual([200, 409]);

    const fresh = await Incident.findById(created.id);
    const actions = fresh.timeline.map((e) => e.action);
    expect(actions.filter((a) => a === "acknowledged")).toHaveLength(1);
    expect(actions.filter((a) => a === "resolved")).toHaveLength(1);
    expect(actions).toEqual(["created", "acknowledged", "resolved"]);
  });
});
