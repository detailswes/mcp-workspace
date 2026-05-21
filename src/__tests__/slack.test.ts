import { describe, it, expect } from "vitest";
import { formatSlackError } from "../slack.js";

describe("formatSlackError", () => {
  it("extracts the Slack SDK error code from data.error", () => {
    const err = { data: { error: "channel_not_found" } };
    expect(formatSlackError(err)).toBe("channel_not_found");
  });

  it("appends response_metadata when present", () => {
    const err = {
      data: { error: "ratelimited", response_metadata: { retry_after: 1 } },
    };
    expect(formatSlackError(err)).toContain("ratelimited");
    expect(formatSlackError(err)).toContain("retry_after");
  });

  it("falls back to Error.message for standard errors", () => {
    expect(formatSlackError(new Error("network failure"))).toBe("network failure");
  });

  it("converts non-Error unknowns via String()", () => {
    expect(formatSlackError("raw string")).toBe("raw string");
    expect(formatSlackError(404)).toBe("404");
  });

  it("returns a string for null", () => {
    expect(formatSlackError(null)).toBe("null");
  });
});
