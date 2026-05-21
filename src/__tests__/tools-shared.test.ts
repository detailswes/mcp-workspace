import { describe, it, expect } from "vitest";
import { enforceChannelAllowlist } from "../tools/shared.js";

describe("enforceChannelAllowlist", () => {
  it("returns null (allow) when no allowlist is configured", () => {
    expect(enforceChannelAllowlist(null, "C_ANY")).toBeNull();
  });

  it("returns null (allow) when the channel is in the allowlist", () => {
    const allowlist = new Set(["C111", "C222"]);
    expect(enforceChannelAllowlist(allowlist, "C111")).toBeNull();
  });

  it("returns an error string when the channel is NOT in the allowlist", () => {
    const allowlist = new Set(["C111"]);
    const result = enforceChannelAllowlist(allowlist, "C999");
    expect(result).toBeTypeOf("string");
    expect(result).toContain("allowlist");
  });

  it("is case-sensitive", () => {
    const allowlist = new Set(["C111"]);
    expect(enforceChannelAllowlist(allowlist, "c111")).not.toBeNull();
  });
});
