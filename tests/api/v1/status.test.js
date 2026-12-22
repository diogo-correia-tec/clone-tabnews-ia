import { describe, expect, inject, it } from "vitest";

describe("GET /api/v1/status", () => {
  it("retorna data/hora atual e dados do banco", async () => {
    const response = await fetch(`${inject("baseUrl")}/api/v1/status`);

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toMatch(/^application\/json/);

    const body = await response.json();

    const updatedAt = new Date(body.updated_at);
    expect(updatedAt.toISOString()).toBe(body.updated_at);
    expect(Date.now() - updatedAt.getTime()).toBeLessThan(60_000);

    const { database } = body.dependencies;
    expect(database.version).toMatch(/^\d+(\.\d+)+$/);
    expect(database.max_connections).toBeGreaterThan(0);
    expect(database.opened_connections).toBeGreaterThanOrEqual(1);
  });
});
