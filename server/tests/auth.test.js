const express = require("express");
const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const User = require("../src/models/User");
const { upsertAdmin } = require("../src/scripts/seed");
const { createAuthRateLimiter } = require("../src/middleware/authRateLimit");
const {
  getExpiresIn,
  getSecret,
  signToken,
  verifyToken,
} = require("../src/utils/jwt");
require("./setup");

let emailSequence = 0;
const testEmails = [];

function nextEmail() {
  const email = `auth-test-${Date.now()}-${emailSequence++}@example.com`;
  testEmails.push(email);
  return email;
}

async function register(email = nextEmail(), overrides = {}) {
  return request(app).post("/api/auth/register").send({
    name: "Test Engineer",
    email,
    password: "a-secure-password",
    ...overrides,
  });
}

describe("authentication API", () => {
  afterAll(async () => {
    await User.deleteMany({ email: { $in: testEmails } });
  });

  test("registers an engineer and does not expose the password hash", async () => {
    const email = nextEmail();
    const response = await register(email);

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({
      name: "Test Engineer",
      email,
      role: "engineer",
    });
    expect(response.body.user.passwordHash).toBeUndefined();
  });

  test("ignores a requested admin role during public registration", async () => {
    const response = await register(nextEmail(), { role: "admin" });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe("engineer");
  });

  test("rejects duplicate email addresses with 409", async () => {
    const email = nextEmail();

    expect((await register(email)).status).toBe(201);
    expect((await register(email)).status).toBe(409);
  });

  test("upserts the seeded admin without creating duplicate accounts", async () => {
    const email = nextEmail();
    const credentials = {
      name: "Seeded Admin",
      email,
      password: "admin-password-123",
    };

    const first = await upsertAdmin(credentials);
    const second = await upsertAdmin(credentials);

    expect(second._id.toString()).toBe(first._id.toString());
    expect(second.role).toBe("admin");
    expect(await User.countDocuments({ email })).toBe(1);
  });

  test("rejects invalid registration input with field details", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ name: " ", email: "not-an-email", password: "short" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(response.body.error.details.map(({ field }) => field)).toEqual(
      expect.arrayContaining(["name", "email", "password"]),
    );
  });

  test("requires a bounded token expiration and verifies signed tokens", () => {
    const expiresIn = process.env.JWT_EXPIRES_IN;
    try {
      delete process.env.JWT_EXPIRES_IN;
      expect(() => getExpiresIn()).toThrow("JWT_EXPIRES_IN");

      process.env.JWT_EXPIRES_IN = "2d";
      expect(() => getExpiresIn()).toThrow("JWT_EXPIRES_IN");

      process.env.JWT_EXPIRES_IN = "1d";
      const payload = verifyToken(signToken("test-user"));
      expect(payload.sub).toBe("test-user");
      expect(payload.exp - payload.iat).toBe(86400);
    } finally {
      if (expiresIn === undefined) {
        delete process.env.JWT_EXPIRES_IN;
      } else {
        process.env.JWT_EXPIRES_IN = expiresIn;
      }
    }
  });

  test("rejects a JWT secret shorter than 32 bytes", () => {
    const secret = process.env.JWT_SECRET;
    try {
      process.env.JWT_SECRET = "too-short";
      expect(() => getSecret()).toThrow("at least 32 bytes");
      process.env.JWT_SECRET = "s".repeat(32);
      expect(getSecret()).toBe("s".repeat(32));
    } finally {
      if (secret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = secret;
      }
    }
  });

  test("rate limits repeated authentication attempts with a consistent error", async () => {
    const limitedApp = express();
    limitedApp.post("/auth", createAuthRateLimiter({ limit: 1 }), (req, res) => {
      res.sendStatus(200);
    });

    expect((await request(limitedApp).post("/auth")).status).toBe(200);
    const response = await request(limitedApp).post("/auth");

    expect(response.status).toBe(429);
    expect(response.body.error).toEqual({
      code: "RATE_LIMITED",
      message: "Too many authentication attempts. Try again later.",
    });
  });

  test("logs in with normalized email and rejects incorrect credentials", async () => {
    const email = nextEmail();
    await register(email);

    const success = await request(app).post("/api/auth/login").send({
      email: email.toUpperCase(),
      password: "a-secure-password",
    });
    expect(success.status).toBe(200);
    expect(success.body.token).toEqual(expect.any(String));
    expect(success.body.user.email).toBe(email);

    const failure = await request(app).post("/api/auth/login").send({
      email,
      password: "incorrect-password",
    });
    expect(failure.status).toBe(401);
  });

  test.each([
    ["missing input", {}],
    ["malformed email", { email: "not-an-email", password: "valid-password" }],
    ["password longer than bcrypt's byte limit", {
      email: "engineer@example.com",
      password: "x".repeat(73),
    }],
  ])("rejects login with %s", async (label, body) => {
    const response = await request(app).post("/api/auth/login").send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  test("returns the current user for a valid token", async () => {
    const registration = await register();
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${registration.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject(registration.body.user);
  });

  test.each([
    ["missing", undefined],
    ["invalid", "not-a-valid-token"],
  ])("rejects a %s token", async (label, token) => {
    const call = request(app).get("/api/auth/me");
    if (token) {
      call.set("Authorization", `Bearer ${token}`);
    }

    const response = await call;
    expect(response.status).toBe(401);
  });

  test("rejects a valid token whose user no longer exists", async () => {
    const token = signToken(new mongoose.Types.ObjectId().toString());
    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(401);
  });
});
