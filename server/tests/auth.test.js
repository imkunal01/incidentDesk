const jwt = require("jsonwebtoken");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const { clearCollections } = require("./setup");

describe("Auth API (/api/auth)", () => {
  beforeEach(async () => {
    await clearCollections(User);
  });

  test("POST /api/auth/register creates an engineer and returns token + safe user", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "  Alice Engineer  ",
      email: "  ALICE@Example.com ",
      password: "Password123!",
    });

    expect(res.status).toBe(201);
    expect(typeof res.body.token).toBe("string");
    expect(res.body.user).toMatchObject({
      name: "Alice Engineer",
      email: "alice@example.com",
      role: "engineer",
    });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.createdAt).toBeDefined();
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test("POST /api/auth/register ignores role-escalation attempts", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "Sneaky User",
      email: "sneaky@example.com",
      password: "Password123!",
      role: "admin",
    });

    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("engineer");

    const stored = await User.findById(res.body.user.id);
    expect(stored.role).toBe("engineer");
  });

  test("POST /api/auth/register rejects duplicate email (case-insensitive) with 409", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123!",
    });

    const dup = await request(app).post("/api/auth/register").send({
      name: "Alice Again",
      email: "ALICE@example.com",
      password: "Password123!",
    });

    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe("CONFLICT");
  });

  test("POST /api/auth/register validates required fields and returns 400", async () => {
    const res = await request(app).post("/api/auth/register").send({
      name: "   ",
      email: "not-an-email",
      password: "short",
    });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(res.body.error.details.map((d) => d.field).sort()).toEqual([
      "email",
      "name",
      "password",
    ]);
  });

  test("POST /api/auth/login succeeds with valid credentials and fails with 401 on wrong credentials", async () => {
    await request(app).post("/api/auth/register").send({
      name: "Bob",
      email: "bob@example.com",
      password: "Password123!",
    });

    const ok = await request(app).post("/api/auth/login").send({
      email: "BOB@example.com",
      password: "Password123!",
    });
    expect(ok.status).toBe(200);
    expect(typeof ok.body.token).toBe("string");
    expect(ok.body.user.email).toBe("bob@example.com");
    expect(ok.body.user.passwordHash).toBeUndefined();

    const wrongPw = await request(app).post("/api/auth/login").send({
      email: "bob@example.com",
      password: "WrongPassword!",
    });
    expect(wrongPw.status).toBe(401);
    expect(wrongPw.body.error.code).toBe("UNAUTHORIZED");

    const unknownEmail = await request(app).post("/api/auth/login").send({
      email: "nobody@example.com",
      password: "Password123!",
    });
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body.error.code).toBe("UNAUTHORIZED");
  });

  test("POST /api/auth/login returns 400 on missing credentials", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("GET /api/auth/me handles valid, missing, invalid, expired, and deleted-user tokens", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      name: "Carol",
      email: "carol@example.com",
      password: "Password123!",
    });
    const { token, user } = reg.body;

    const valid = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(valid.status).toBe(200);
    expect(valid.body.user.id).toBe(user.id);
    expect(valid.body.user.passwordHash).toBeUndefined();

    const missing = await request(app).get("/api/auth/me");
    expect(missing.status).toBe(401);

    const invalid = await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer not-a-real-token");
    expect(invalid.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: -1 },
    );
    const expired = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);
    expect(expired.status).toBe(401);

    await User.findByIdAndDelete(user.id);
    const deletedUser = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);
    expect(deletedUser.status).toBe(401);
  });

  test("returns 400 INVALID_JSON on malformed JSON payload", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{invalid-json");

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_JSON");
  });
});
