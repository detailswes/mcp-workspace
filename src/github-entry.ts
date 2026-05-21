/**
 * Loads project `.env`, validates GitHub token, then starts the official GitHub MCP server.
 * Keeps secrets in `.env` while Cursor runs a single workspace MCP config.
 */
import "dotenv/config";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

const token = process.env.GITHUB_PERSONAL_ACCESS_TOKEN?.trim();
if (!token) {
  console.error(
    "GITHUB_PERSONAL_ACCESS_TOKEN is required. Add it to .env (see .env.example).",
  );
  process.exit(1);
}

// Use createRequire so Node throws a clear MODULE_NOT_FOUND error if the upstream
// package ever restructures, rather than silently producing a wrong path.
const require = createRequire(import.meta.url);
const githubServerPath = require.resolve("@modelcontextprotocol/server-github");

await import(pathToFileURL(githubServerPath).href);
