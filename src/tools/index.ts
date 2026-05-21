import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ToolContext } from "./shared.js";

import { registerChannelTools } from "./channel-tools.js";
import { registerDmTools } from "./dm-tools.js";
import { registerMessagingTools } from "./messaging-tools.js";
import { registerUserTools } from "./user-tools.js";

export type { ToolContext };

export function registerSlackTools(server: McpServer, ctx: ToolContext): void {
  registerChannelTools(server, ctx);
  registerMessagingTools(server, ctx);
  registerUserTools(server, ctx);
  registerDmTools(server, ctx);
}
