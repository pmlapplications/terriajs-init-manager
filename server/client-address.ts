// The client's IP address, for the request log, taking TRUST_PROXY reverse
// proxies into account.
//
// Each proxy appends the address it received the request from to
// X-Forwarded-For, so with n trusted proxies the client is the nth entry from
// the right. Entries further left were sent by the client and could be anything.

import { isIP } from "node:net";

/** Parses TRUST_PROXY: the number of reverse proxies in front of the server. */
export function parseTrustProxy(value: string | undefined): number {
  const v = (value ?? "").trim().toLowerCase();
  if (v === "" || v === "false") return 0;
  if (v === "true") return 1;
  if (/^\d+$/.test(v)) return Number(v);
  throw new Error(`TRUST_PROXY must be true, false or a number of proxies (got "${value}")`);
}

// IPv4 clients of a dual-stack server show as ::ffff:1.2.3.4.
const tidy = (address: string) => address.trim().replace(/^::ffff:(?=\d+\.)/i, "");

/**
 * The client's address: the socket's, or with `trustedProxies` set, the one the
 * outermost trusted proxy saw. Falls back to the socket's address if that entry
 * isn't an IP address, and returns "-" when there is no socket.
 */
export function clientAddress(socketAddress: string | undefined, forwardedFor: string | undefined, trustedProxies: number): string {
  const socket = socketAddress ? tidy(socketAddress) : "-";
  if (!trustedProxies || !forwardedFor) return socket;
  const hops = [...forwardedFor.split(","), socket];
  const candidate = tidy(hops[Math.max(0, hops.length - 1 - trustedProxies)]);
  return isIP(candidate) ? candidate : socket;
}
