// Runs the API server (server/app.ts) on PORT, default 3000.

import { serve } from "@hono/node-server";
import { app } from "./app.ts";
import { log } from "./log.ts";
import { VERSION } from "./version.ts";

// logrotate moves LOG_FILE aside and sends SIGHUP; start writing a new one.
process.on("SIGHUP", () => {
  try {
    log.reopen();
  } catch (e) {
    log.error("Can't reopen the log file:", e);
  }
});

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, () => log.info(`TerriaJS Init Manager ${VERSION} listening on http://localhost:${port}`));
