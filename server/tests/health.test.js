const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
require("./setup");

describe("GET /api/health", () => {
  test("reports the API and test database as healthy", async () => {
    const ping = jest.spyOn(mongoose.connection.db, "command");

    try {
      const response = await request(app).get("/api/health");

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        status: "ok",
        services: { api: "healthy", mongodb: "healthy" },
      });
      expect(ping).toHaveBeenCalledWith({ ping: 1 });
    } finally {
      ping.mockRestore();
    }
  });

  test("reports MongoDB as unhealthy when its ping fails", async () => {
    const ping = jest
      .spyOn(mongoose.connection.db, "command")
      .mockRejectedValue(new Error("MongoDB ping failed"));

    try {
      const response = await request(app).get("/api/health");

      expect(response.status).toBe(503);
      expect(response.body).toEqual({
        status: "degraded",
        services: { api: "healthy", mongodb: "unhealthy" },
      });
    } finally {
      ping.mockRestore();
    }
  });

  test("returns the central error shape for an unknown route", async () => {
    const response = await request(app).get("/api/missing");

    expect(response.status).toBe(404);
    expect(response.body.error).toEqual({
      code: "NOT_FOUND",
      message: "Route not found.",
    });
  });
});
