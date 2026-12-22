// Request logging. The test config turns it off; the app reads LOG_REQUESTS on
// import, so it is turned back on before importing it.

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

process.env.LOG_REQUESTS = "true";
const { Client, PASSWORD, loggedInClient, resetDatabase } = await import("./helpers.ts");
const { pool } = await import("../db.ts");

let client: InstanceType<typeof Client>;
let email: string;

beforeAll(async () => {
  await resetDatabase();
  ({ client, email } = await loggedInClient());
});
afterAll(async () => {
  await pool.end();
});

const logged = async (send: () => Promise<unknown>) => {
  const log = vi.spyOn(console, "log").mockImplementation(() => {});
  try {
    await send();
    return log.mock.calls.map((args) => String(args[0]));
  } finally {
    log.mockRestore();
  }
};

describe("request logging", () => {
  it("logs one line per request: time, client address, method, path and query, status, duration", async () => {
    const lines = await logged(() => client.get("/api/members?q=sea&page=2"));
    expect(lines).toHaveLength(1);
    // In-process requests have no socket, so no address.
    expect(lines[0]).toMatch(/^\d{4}-\d\d-\d\dT[\d:.]+Z - GET \/api\/members\?q=sea&page=2 200 \d+ms$/);
  });

  it("logs the client's address over a real connection", async () => {
    const { serve } = await import("@hono/node-server");
    const { app } = await import("../app.ts");
    const server = serve({ fetch: app.fetch, port: 0, hostname: "127.0.0.1" });
    await new Promise((resolve) => server.once("listening", resolve));
    try {
      const { port } = server.address() as { port: number };
      const lines = await logged(() => fetch(`http://127.0.0.1:${port}/api/health`).then((r) => r.text()));
      expect(lines).toEqual([expect.stringMatching(/Z 127\.0\.0\.1 GET \/api\/health 200 \d+ms$/)]);
    } finally {
      server.close();
    }
  });

  it("logs the status of rejected requests", async () => {
    expect(await logged(() => new Client().get("/api/users"))).toEqual([expect.stringMatching(/ GET \/api\/users 401 \d+ms$/)]);
    expect(await logged(() => client.get("/api/items/no-such-type"))).toEqual([expect.stringMatching(/ 404 \d+ms$/)]);
  });

  it("never logs request bodies", async () => {
    const lines = await logged(() => new Client().login(email, PASSWORD));
    expect(lines).toEqual([expect.stringMatching(/ POST \/api\/auth\/login 200 \d+ms$/)]);
    expect(lines.join()).not.toContain(PASSWORD);
  });
});
