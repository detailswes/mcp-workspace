import "dotenv/config";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { SERVER_NAME, SERVER_VERSION } from "./constants.js";
import { loadConfig } from "./config.js";
import { createSlackClient } from "./slack.js";
import { registerSlackTools } from "./tools/index.js";

async function main(): Promise<void> {
  const config = loadConfig();

  const slack = await createSlackClient({
    botToken: config.slack.botToken,
    expectedTeamId: config.slack.teamId,
  });

  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });

  registerSlackTools(server, {
    slack,
    channelAllowlist: config.slack.channelAllowlist,
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error(`[${SERVER_NAME}] fatal: ${message}`);
  process.exit(1);
});
