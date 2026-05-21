import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod";

import { okJson, toolError } from "../mcpResult.js";
import { formatSlackError } from "../slack.js";
import { channelIdSchema, messageTextSchema, threadTsSchema } from "../slack-schemas.js";
import { withTimeout, SLACK_API_TIMEOUT_MS } from "../utils.js";
import { enforceChannelAllowlist, type ToolContext } from "./shared.js";

export function registerMessagingTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "slack_post_message",
    {
      description:
        "Post a new message to a Slack channel. " +
        "The bot must already be a member unless auto_join is set to true, " +
        "in which case it will join the public channel as a side effect before posting.",
      inputSchema: {
        channel_id: channelIdSchema.describe("Channel ID (C… or G…)"),
        text: messageTextSchema.describe("Message text (max 40,000 chars)"),
        auto_join: z
          .boolean()
          .default(false)
          .describe("Automatically join the channel if the bot is not a member (default false)"),
      },
    },
    async ({ channel_id, text, auto_join }) => {
      try {
        const allowlistError = enforceChannelAllowlist(ctx.channelAllowlist, channel_id);
        if (allowlistError) return toolError(allowlistError);

        const doPost = () =>
          withTimeout(
            ctx.slack.chat.postMessage({ channel: channel_id, text }),
            SLACK_API_TIMEOUT_MS,
            "chat.postMessage",
          );

        let res = await doPost();

        if (!res.ok && res.error === "not_in_channel" && auto_join) {
          await withTimeout(
            ctx.slack.conversations.join({ channel: channel_id }),
            SLACK_API_TIMEOUT_MS,
            "conversations.join",
          );
          res = await doPost();
        }

        if (!res.ok) return toolError(res.error ?? "chat.postMessage failed");
        return okJson({ ok: true, channel: res.channel, ts: res.ts, message: res.message });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );

  server.registerTool(
    "slack_reply_to_thread",
    {
      description: "Reply to an existing thread (parent message identified by thread_ts).",
      inputSchema: {
        channel_id: channelIdSchema.describe("Channel ID containing the thread"),
        thread_ts: threadTsSchema.describe("Parent message timestamp"),
        text: messageTextSchema.describe("Reply text"),
      },
    },
    async ({ channel_id, thread_ts, text }) => {
      try {
        const allowlistError = enforceChannelAllowlist(ctx.channelAllowlist, channel_id);
        if (allowlistError) return toolError(allowlistError);

        const res = await withTimeout(
          ctx.slack.chat.postMessage({ channel: channel_id, thread_ts, text }),
          SLACK_API_TIMEOUT_MS,
          "chat.postMessage (thread)",
        );
        if (!res.ok) return toolError(res.error ?? "chat.postMessage (thread) failed");
        return okJson({ ok: true, channel: res.channel, ts: res.ts });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );

  server.registerTool(
    "slack_add_reaction",
    {
      description: "Add an emoji reaction to a message. Pass the emoji name without colons (e.g. thumbsup).",
      inputSchema: {
        channel_id: channelIdSchema.describe("Channel ID containing the message"),
        timestamp: threadTsSchema.describe("Timestamp of the message to react to"),
        reaction: z.string().min(1).describe("Emoji name without colons (e.g. thumbsup, white_check_mark)"),
      },
    },
    async ({ channel_id, timestamp, reaction }) => {
      try {
        const allowlistError = enforceChannelAllowlist(ctx.channelAllowlist, channel_id);
        if (allowlistError) return toolError(allowlistError);

        const res = await withTimeout(
          ctx.slack.reactions.add({
            channel: channel_id,
            timestamp,
            name: reaction.replace(/^:|:$/g, ""),
          }),
          SLACK_API_TIMEOUT_MS,
          "reactions.add",
        );
        if (!res.ok) return toolError(res.error ?? "reactions.add failed");
        return okJson({ ok: true });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );
}
