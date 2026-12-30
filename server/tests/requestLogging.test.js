const express = require("express");
const request = require("supertest");
const logger = require("../src/utils/logger");
const requestLogger = require("../src/middleware/requestLogger");

function createTestApp() {
  const app = express();
  app.use(requestLogger);
  app.get("/success", (req, res) => res.status(200).send("ok"));
  app.get("/failure", (req, res) => res.status(500).send("failed"));
  app.get("/items/:itemId", (req, res) => res.status(200).send("ok"));
  return app;
}

describe("request logging middleware", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("logs method, path, status, and response time for successful requests", async () => {
    const log = jest.spyOn(logger, "info");
    const app = createTestApp();

    await request(app).get("/success");

    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/success 200 \d+(?:\.\d+)? ms$/),
    );
  });

  test("logs non-success statuses without logging sensitive request data", async () => {
    const log = jest.spyOn(logger, "info");
    const app = createTestApp();
    const secret = "do-not-log-this-token";

    await request(app)
      .get(`/failure?token=${secret}`)
      .set("Authorization", `Bearer ${secret}`);

    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/failure 500 \d+(?:\.\d+)? ms$/),
    );
    expect(log.mock.calls.flat().join(" ")).not.toContain(secret);
  });

  test("logs not-found responses", async () => {
    const log = jest.spyOn(logger, "info");
    const app = createTestApp();

    await request(app).get("/missing");

    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \[unmatched\] 404 \d+(?:\.\d+)? ms$/),
    );
  });

  test("logs route templates instead of raw path parameters", async () => {
    const log = jest.spyOn(logger, "info");
    const app = createTestApp();

    await request(app).get("/items/private-token-value");

    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/items\/:itemId 200 \d+(?:\.\d+)? ms$/),
    );
    expect(log.mock.calls.flat().join(" ")).not.toContain("private-token-value");
  });
});
