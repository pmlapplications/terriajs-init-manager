// The server's log: timestamped lines to standard output (errors to standard
// error), and also appended to LOG_FILE if it is set, e.g. in a mounted volume.
//
// The file is opened at startup, so a path the server can't write to stops it
// there rather than losing the log. On SIGHUP (server/index.ts) it is reopened,
// so logrotate can move it aside and signal the server to start a new one.

import { createWriteStream, mkdirSync, openSync, type WriteStream } from "node:fs";
import { dirname, resolve } from "node:path";
import { format } from "node:util";

export class Log {
  readonly file: string | undefined;
  #stream: WriteStream | null = null;

  constructor(file?: string) {
    this.file = file ? resolve(file) : undefined;
    this.reopen();
  }

  /** (Re)opens the log file, appending; the old one is closed once its pending lines are written. */
  reopen() {
    const file = this.file;
    if (!file) return;
    mkdirSync(dirname(file), { recursive: true });
    // Opened synchronously so a bad path or permissions fail here, not on the first write.
    const stream = createWriteStream(file, { fd: openSync(file, "a") });
    stream.on("error", (e) => console.error(`Can't write to log file ${file}: ${e.message}`));
    const old = this.#stream;
    this.#stream = stream;
    old?.end();
  }

  info(...args: unknown[]) {
    this.#write(console.log, args);
  }

  error(...args: unknown[]) {
    this.#write(console.error, args);
  }

  /** Writes out pending lines and closes the file. */
  close(): Promise<void> {
    const stream = this.#stream;
    this.#stream = null;
    return new Promise((done) => (stream ? stream.end(done) : done()));
  }

  #write(print: (line: string) => void, args: unknown[]) {
    const line = `${new Date().toISOString()} ${format(...args)}`;
    print(line);
    this.#stream?.write(line + "\n");
  }
}

export const log = new Log(process.env.LOG_FILE || undefined);
