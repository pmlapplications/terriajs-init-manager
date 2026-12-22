import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Log } from "./log.ts";

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "tlm-log-"));
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
  rmSync(dir, { recursive: true, force: true });
});

const TIMESTAMP = /^\d{4}-\d\d-\d\dT[\d:.]+Z /;

describe("Log", () => {
  it("prints timestamped lines without a file", async () => {
    const log = new Log();
    log.info("hello %s", "world");
    log.error("oops");
    expect(vi.mocked(console.log).mock.calls[0][0]).toMatch(new RegExp(TIMESTAMP.source + "hello world$"));
    expect(vi.mocked(console.error).mock.calls[0][0]).toMatch(new RegExp(TIMESTAMP.source + "oops$"));
    await log.close();
  });

  it("also appends info and errors to the file, creating its folder", async () => {
    const file = join(dir, "logs", "app.log");
    const log = new Log(file);
    log.info("one");
    log.error(new Error("two"));
    await log.close();
    const lines = readFileSync(file, "utf8").split("\n");
    expect(lines[0]).toMatch(new RegExp(TIMESTAMP.source + "one$"));
    expect(lines[1]).toMatch(new RegExp(TIMESTAMP.source + "Error: two$"));
    expect(console.log).toHaveBeenCalledTimes(1);
  });

  it("appends to an existing file", async () => {
    const file = join(dir, "app.log");
    writeFileSync(file, "earlier\n");
    const log = new Log(file);
    log.info("later");
    await log.close();
    expect(readFileSync(file, "utf8")).toMatch(/^earlier\n.* later\n$/);
  });

  it("starts a new file on reopen, after the old one is moved aside", async () => {
    const file = join(dir, "app.log");
    const log = new Log(file);
    log.info("before");
    renameSync(file, `${file}.1`);
    log.reopen();
    log.info("after");
    await log.close();
    // Give the old stream's end a moment; it finishes after its pending write.
    await new Promise((r) => setTimeout(r, 20));
    expect(readFileSync(`${file}.1`, "utf8")).toMatch(/ before\n$/);
    expect(readFileSync(file, "utf8")).toMatch(/^[^\n]* after\n$/);
  });

  it("fails straight away if the file can't be opened", () => {
    const notADir = join(dir, "file");
    writeFileSync(notADir, "");
    expect(() => new Log(join(notADir, "app.log"))).toThrow();
  });
});
