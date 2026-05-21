import { describe, it, expect } from "vitest";
import { loadConfig } from "../config.js";

describe("loadConfig", () => {
  it("throws when SLACK_BOT_TOKEN is missing", () => {
    expect(() => loadConfig({})).toThrow("Invalid environment configuration");
  });

  it("throws when token does not start with xoxb-", () => {
    expect(() =>
      loadConfig({ SLACK_BOT_TOKEN: "xoxa-invalid", SLACK_TEAM_ID: "T123" }),
    ).toThrow("xoxb-");
  });

  it("throws when SLACK_TEAM_ID does not start with T", () => {
    expect(() =>
      loadConfig({ SLACK_BOT_TOKEN: "xoxb-valid", SLACK_TEAM_ID: "invalid" }),
    ).toThrow("must start with T");
  });

  it("returns null channelAllowlist when SLACK_CHANNEL_IDS is absent", () => {
    const config = loadConfig({ SLACK_BOT_TOKEN: "xoxb-valid", SLACK_TEAM_ID: "T123" });
    expect(config.slack.channelAllowlist).toBeNull();
  });

  it("returns null channelAllowlist when SLACK_CHANNEL_IDS is empty string", () => {
    const config = loadConfig({
      SLACK_BOT_TOKEN: "xoxb-valid",
      SLACK_TEAM_ID: "T123",
      SLACK_CHANNEL_IDS: "  ",
    });
    expect(config.slack.channelAllowlist).toBeNull();
  });

  it("parses SLACK_CHANNEL_IDS into a Set", () => {
    const config = loadConfig({
      SLACK_BOT_TOKEN: "xoxb-valid",
      SLACK_TEAM_ID: "T123",
      SLACK_CHANNEL_IDS: "C111, C222, C333",
    });
    expect(config.slack.channelAllowlist).toEqual(new Set(["C111", "C222", "C333"]));
  });

  it("maps env values onto the config shape", () => {
    const config = loadConfig({ SLACK_BOT_TOKEN: "xoxb-abc", SLACK_TEAM_ID: "TABC" });
    expect(config.slack.botToken).toBe("xoxb-abc");
    expect(config.slack.teamId).toBe("TABC");
  });
});
