import type { WebClient } from "@slack/web-api";

export type ToolContext = {
  slack: WebClient;
  channelAllowlist: Set<string> | null;
};

/**
 * `null` — the channel is allowed (no restriction configured or channel is in the list).
 * `string` — a human-readable error to return directly to the caller.
 */
export type AllowlistError = string | null;

export function enforceChannelAllowlist(
  allowlist: Set<string> | null,
  channelId: string,
): AllowlistError {
  if (!allowlist) return null;
  return allowlist.has(channelId)
    ? null
    : "channel_id is not in the configured SLACK_CHANNEL_IDS allowlist.";
}
