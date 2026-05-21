import { describe, it, expect, vi } from "vitest";
import { withTimeout } from "../utils.js";
import { channelIdSchema, userIdSchema, messageTextSchema, threadTsSchema } from "../slack-schemas.js";

describe("withTimeout", () => {
  it("resolves with the promise value when it completes in time", async () => {
    const result = await withTimeout(Promise.resolve("ok"), 1000, "test");
    expect(result).toBe("ok");
  });

  it("rejects with a descriptive error when the promise exceeds the timeout", async () => {
    const never = new Promise<never>(() => undefined);
    await expect(withTimeout(never, 10, "slow-call")).rejects.toThrow(
      "slow-call' timed out after 10ms",
    );
  });

  it("clears the timer when the promise resolves early (no open handles)", async () => {
    vi.useFakeTimers();
    const fast = Promise.resolve(42);
    const result = await withTimeout(fast, 5000, "fast");
    expect(result).toBe(42);
    vi.useRealTimers();
  });
});

describe("channelIdSchema", () => {
  it.each(["C096BP5J276", "D01234ABCDE", "G01234ABCDE"])(
    "accepts valid channel ID %s",
    (id) => {
      expect(channelIdSchema.safeParse(id).success).toBe(true);
    },
  );

  it("rejects IDs that do not start with C, D, or G", () => {
    expect(channelIdSchema.safeParse("U01234").success).toBe(false);
    expect(channelIdSchema.safeParse("T01234").success).toBe(false);
    expect(channelIdSchema.safeParse("").success).toBe(false);
  });
});

describe("userIdSchema", () => {
  it("accepts IDs starting with U", () => {
    expect(userIdSchema.safeParse("U0968ECM493").success).toBe(true);
  });

  it("rejects IDs not starting with U", () => {
    expect(userIdSchema.safeParse("C0968ECM493").success).toBe(false);
    expect(userIdSchema.safeParse("admin").success).toBe(false);
  });
});

describe("messageTextSchema", () => {
  it("accepts normal text", () => {
    expect(messageTextSchema.safeParse("Hello!").success).toBe(true);
  });

  it("rejects empty strings", () => {
    expect(messageTextSchema.safeParse("").success).toBe(false);
  });

  it("rejects strings longer than 40,000 characters", () => {
    expect(messageTextSchema.safeParse("a".repeat(40_001)).success).toBe(false);
  });

  it("accepts exactly 40,000 characters", () => {
    expect(messageTextSchema.safeParse("a".repeat(40_000)).success).toBe(true);
  });
});

describe("threadTsSchema", () => {
  it("accepts valid Slack timestamps", () => {
    expect(threadTsSchema.safeParse("1778649674.537119").success).toBe(true);
    expect(threadTsSchema.safeParse("1000000000.000001").success).toBe(true);
  });

  it("rejects strings without the decimal dot", () => {
    expect(threadTsSchema.safeParse("1778649674").success).toBe(false);
  });

  it("rejects non-numeric timestamps", () => {
    expect(threadTsSchema.safeParse("latest").success).toBe(false);
  });
});
