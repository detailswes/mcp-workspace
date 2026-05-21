import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod";

import { okJson, toolError } from "../mcpResult.js";
import { formatSlackError } from "../slack.js";
import { userIdSchema } from "../slack-schemas.js";
import { withTimeout, SLACK_API_TIMEOUT_MS } from "../utils.js";
import type { ToolContext } from "./shared.js";

export function registerUserTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    "slack_get_users",
    {
      description: "List workspace members with basic profile fields. Supports pagination.",
      inputSchema: {
        limit: z
          .coerce.number()
          .int()
          .min(1)
          .max(200)
          .optional()
          .describe("Max users to return (default 100)"),
        cursor: z.string().optional().describe("Pagination cursor from a previous call"),
      },
    },
    async ({ limit, cursor }) => {
      try {
        const res = await withTimeout(
          ctx.slack.users.list({ limit: limit ?? 100, cursor: cursor || undefined }),
          SLACK_API_TIMEOUT_MS,
          "users.list",
        );
        if (!res.ok) return toolError(res.error ?? "users.list failed");

        const members = (res.members ?? []).map((u) => ({
          id: u.id,
          name: u.name,
          real_name: u.real_name,
          is_bot: u.is_bot,
          deleted: u.deleted,
          profile: u.profile
            ? {
                display_name: u.profile.display_name,
                real_name: u.profile.real_name,
                email: u.profile.email,
              }
            : undefined,
        }));

        return okJson({ members, response_metadata: res.response_metadata });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );

  server.registerTool(
    "slack_get_user_profile",
    {
      description: "Fetch the full profile for a single workspace user.",
      inputSchema: {
        user_id: userIdSchema.describe("User ID (U…)"),
      },
    },
    async ({ user_id }) => {
      try {
        const res = await withTimeout(
          ctx.slack.users.info({ user: user_id }),
          SLACK_API_TIMEOUT_MS,
          "users.info",
        );
        if (!res.ok) return toolError(res.error ?? "users.info failed");
        return okJson({ user: res.user });
      } catch (e) {
        return toolError(formatSlackError(e));
      }
    },
  );
}
