/**
 * Reusable Zod primitives for Slack entity IDs and message text.
 * Imported by tool input schemas so validation rules are defined once.
 */
import * as z from "zod";

/** Accepts Slack public-channel (C…), DM (D…), and group-DM (G…) IDs. */
export const channelIdSchema = z
  .string()
  .regex(/^[CDG]/, "must start with C, D, or G (Slack channel/DM ID)");

/** Accepts Slack user IDs (U…). */
export const userIdSchema = z
  .string()
  .regex(/^U/, "must start with U (Slack user ID)");

/** Constrains message text to Slack's documented 40,000-character limit. */
export const messageTextSchema = z
  .string()
  .min(1, "message text cannot be empty")
  .max(40_000, "message text exceeds Slack's 40,000-character limit");

/** Validates a Slack message timestamp, e.g. "1234567890.123456". */
export const threadTsSchema = z
  .string()
  .regex(/^\d+\.\d+$/, "thread_ts must be a Slack timestamp (e.g. 1234567890.123456)");
