import { describe, expect, it } from "vitest";
import { clientAddress, parseTrustProxy } from "./client-address.ts";

describe("parseTrustProxy", () => {
  it("reads off, true and a number of proxies", () => {
    expect(parseTrustProxy(undefined)).toBe(0);
    expect(parseTrustProxy("")).toBe(0);
    expect(parseTrustProxy("false")).toBe(0);
    expect(parseTrustProxy("TRUE")).toBe(1);
    expect(parseTrustProxy("2")).toBe(2);
  });

  it("rejects anything else", () => {
    expect(() => parseTrustProxy("yes")).toThrow(/TRUST_PROXY/);
    expect(() => parseTrustProxy("-1")).toThrow(/TRUST_PROXY/);
  });
});

describe("clientAddress", () => {
  it("uses the socket address when no proxy is trusted", () => {
    expect(clientAddress("10.0.0.2", "1.2.3.4", 0)).toBe("10.0.0.2");
  });

  it("shows IPv4-mapped addresses as IPv4", () => {
    expect(clientAddress("::ffff:10.0.0.2", undefined, 0)).toBe("10.0.0.2");
    expect(clientAddress("::1", undefined, 0)).toBe("::1");
  });

  it("is - with no socket", () => {
    expect(clientAddress(undefined, undefined, 0)).toBe("-");
  });

  it("takes the address the trusted proxy saw", () => {
    expect(clientAddress("10.0.0.2", "203.0.113.7", 1)).toBe("203.0.113.7");
    expect(clientAddress("10.0.0.2", "2001:db8::1", 1)).toBe("2001:db8::1");
  });

  it("ignores entries the client added before the proxy", () => {
    expect(clientAddress("10.0.0.2", "6.6.6.6, 203.0.113.7", 1)).toBe("203.0.113.7");
  });

  it("counts several proxies from the right", () => {
    expect(clientAddress("10.0.0.2", "6.6.6.6, 203.0.113.7, 10.0.0.9", 2)).toBe("203.0.113.7");
  });

  it("uses the socket address without the header", () => {
    expect(clientAddress("10.0.0.2", undefined, 1)).toBe("10.0.0.2");
  });

  it("falls back to the socket address for entries that aren't IP addresses", () => {
    expect(clientAddress("10.0.0.2", "not an ip 200 0ms", 1)).toBe("10.0.0.2");
  });
});
