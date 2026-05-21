import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { okJson, toolError } from "../mcpResult.js";
import { formatSlackError } from "../slack.js";
import { userIdSchema, messageTextSchema } from "../slack-schemas.js";
import { withTimeout, SLACK_API_TIMEOUT_MS } from "../utils.js";
import type { ToolContext } from "./shared.js";

export function registerDmTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "slack_open_dm",
    {
      description:
        "Open (or find) the direct message channel between the bot and a user. " +
        "Returns the DM channel ID (D…). Requires the im:write scope.",
      inputSchema: {
        user_id: userIdSchema.describe("User ID (U…) to open a DM with"),
      },
    },
    async ({ user_id }) => {
      try {
        const res = await withTimeout(
          ctx.slack.conversations.open({ users: user_id, return_im: true }),
          SLACK_API_TIMEOUT_MS,
          "conversations.open",
        );
        if (!res.ok) return toolError(res.error ?? "conversations.open failed");
        if (!res.channel?.id) return toolError("conversations.open returned no channel id");
        return okJson({ channel_id: res.channel.id, channel: res.channel });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );

  server.registerTool(
    "slack_post_dm",
    {
      description:
        "Send a direct message to an individual user. " +
        "Opens a DM conversation (conversations.open) then posts the message in a single call. " +
        "Requires the im:write and chat:write scopes.",
      inputSchema: {
        user_id: userIdSchema.describe("User ID (U…) to message"),
        text: messageTextSchema.describe("Message text"),
      },
    },
    async ({ user_id, text }) => {
      try {
        const open = await withTimeout(
          ctx.slack.conversations.open({ users: user_id, return_im: true }),
          SLACK_API_TIMEOUT_MS,
          "conversations.open",
        );
        if (!open.ok) return toolError(open.error ?? "conversations.open failed");

        const channelId = open.channel?.id;
        if (!channelId) return toolError("conversations.open returned no channel id");

        const res = await withTimeout(
          ctx.slack.chat.postMessage({ channel: channelId, text }),
          SLACK_API_TIMEOUT_MS,
          "chat.postMessage",
        );
        if (!res.ok) return toolError(res.error ?? "chat.postMessage failed");

        return okJson({ ok: true, channel: res.channel, ts: res.ts, message: res.message });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );
}
