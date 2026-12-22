// The built frontend, served from DIST_DIR when NODE_ENV is production. The app
// reads both on import, so they are set before importing it.

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dist = mkdtempSync(join(tmpdir(), "tlm-dist-"));
mkdirSync(join(dist, "assets"));
writeFileSync(join(dist, "index.html"), "<title>App</title>");
writeFileSync(join(dist, "assets", "app.js"), "console.log(1)");
process.env.NODE_ENV = "production";
process.env.DIST_DIR = dist;

const { Client, loggedInClient, resetDatabase } = await import("./helpers.ts");
const { pool } = await import("../db.ts");

let client: InstanceType<typeof Client>;

beforeAll(async () => {
  await resetDatabase();
  ({ client } = await loggedInClient());
});
afterAll(async () => {
  rmSync(dist, { recursive: true, force: true });
  await pool.end();
});

describe("frontend in production", () => {
  it("serves the app's files", async () => {
    const res = await new Client().get("/assets/app.js");
    expect(res.status).toBe(200);
    expect(res.body).toBe("console.log(1)");
  });

  it("serves index.html for other page paths", async () => {
    for (const path of ["/", "/some/page"]) {
      const res = await new Client().get(path);
      expect(res.status).toBe(200);
      expect(res.body).toBe("<title>App</title>");
    }
  });

  it("gives unknown API paths a JSON 404, not the app", async () => {
    const res = await client.get("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Not found" });
  });

  it("still asks for a login before anything else under /api", async () => {
    expect((await new Client().get("/api/nope")).status).toBe(401);
  });
});
