import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod";

import { okJson, toolError } from "../mcpResult.js";
import { formatSlackError } from "../slack.js";
import { channelIdSchema, threadTsSchema } from "../slack-schemas.js";
import { withTimeout, SLACK_API_TIMEOUT_MS } from "../utils.js";
import { enforceChannelAllowlist, type ToolContext } from "./shared.js";

export function registerChannelTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "slack_list_channels",
    {
      description:
        "List public channels in the workspace. Supports pagination. " +
        "If SLACK_CHANNEL_IDS is configured on the server, only those channels are returned.",
      inputSchema: {
        limit: z
          .coerce.number()
          .int()
          .min(1)
          .max(200)
          .optional()
          .describe("Max channels to return (default 100)"),
        cursor: z.string().optional().describe("Pagination cursor from a previous call"),
      },
    },
    async ({ limit, cursor }) => {
      try {
        const res = await withTimeout(
          ctx.slack.conversations.list({
            types: "public_channel",
            limit: limit ?? 100,
            cursor: cursor || undefined,
            exclude_archived: true,
          }),
          SLACK_API_TIMEOUT_MS,
          "conversations.list",
        );
        if (!res.ok) return toolError(res.error ?? "conversations.list failed");

        let channels = res.channels ?? [];
        // Capture allowlist before the arrow function to avoid re-reading a possibly-null field.
        const allowlist = ctx.channelAllowlist;
        if (allowlist) {
          channels = channels.filter((c) => c.id != null && allowlist.has(c.id));
        }

        return okJson({
          channels: channels.map((c) => ({
            id: c.id,
            name: c.name,
            is_private: c.is_private,
            is_archived: c.is_archived,
            num_members: c.num_members,
          })),
          response_metadata: res.response_metadata,
        });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );

  server.registerTool(
    "slack_get_channel_history",
    {
      description: "Fetch recent messages from a channel.",
      inputSchema: {
        channel_id: channelIdSchema.describe("Channel ID (C… or G…)"),
        limit: z
          .coerce.number()
          .int()
          .min(1)
          .max(200)
          .optional()
          .describe("Number of messages to return (default 10)"),
      },
    },
    async ({ channel_id, limit }) => {
      try {
        const allowlistError = enforceChannelAllowlist(ctx.channelAllowlist, channel_id);
        if (allowlistError) return toolError(allowlistError);

        const res = await withTimeout(
          ctx.slack.conversations.history({ channel: channel_id, limit: limit ?? 10 }),
          SLACK_API_TIMEOUT_MS,
          "conversations.history",
        );
        if (!res.ok) return toolError(res.error ?? "conversations.history failed");
        return okJson({
          messages: res.messages,
          has_more: res.has_more,
          response_metadata: res.response_metadata,
        });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );

  server.registerTool(
    "slack_get_thread_replies",
    {
      description: "List all replies in a thread.",
      inputSchema: {
        channel_id: channelIdSchema.describe("Channel ID containing the thread"),
        thread_ts: threadTsSchema.describe("Parent message ts (e.g. 1234567890.123456)"),
      },
    },
    async ({ channel_id, thread_ts }) => {
      try {
        const allowlistError = enforceChannelAllowlist(ctx.channelAllowlist, channel_id);
        if (allowlistError) return toolError(allowlistError);

        const res = await withTimeout(
          ctx.slack.conversations.replies({ channel: channel_id, ts: thread_ts }),
          SLACK_API_TIMEOUT_MS,
          "conversations.replies",
        );
        if (!res.ok) return toolError(res.error ?? "conversations.replies failed");
        return okJson({ messages: res.messages, has_more: res.has_more });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );
}
