# Slack + GitHub MCP for Cursor

> Control Slack and GitHub directly from the Cursor AI chat - no tab-switching, no copy-pasting IDs, no context loss.

![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)
![Tests](https://img.shields.io/badge/tests-39%20passing-brightgreen)
![License](https://img.shields.io/badge/license-MIT-lightgrey)

---

## Table of Contents

- [The Problem](#the-problem)
- [The Solution](#the-solution)
- [Features](#features)
- [Why MCP Over a Script?](#why-mcp-over-a-script)
- [Architecture](#architecture)
- [Quick Start](#quick-start)
- [Slack App Setup](#slack-app-setup)
- [GitHub Token Setup](#github-token-setup)
- [Configuration](#configuration)
- [Installation & Build](#installation--build)
- [Connecting to Cursor](#connecting-to-cursor)
- [Development](#development)
- [Project Structure](#project-structure)
- [Security](#security)
- [Contributing](#contributing)
- [License](#license)

---

## The Problem

Developers lose flow constantly. While deep in a coding session you need to:

- Post a progress update in a Slack channel
- Notify a teammate via DM
- Search for a repository or piece of code on GitHub
- Open an issue or create a pull request

Every one of those tasks forces you to leave your editor, navigate to a browser, find the right place, complete the action, and come back. That context switch costs focus and time - repeatedly.

---

## The Solution

This project implements a **[Model Context Protocol (MCP)](https://modelcontextprotocol.io)** server that gives Cursor's AI direct, secure access to both Slack and GitHub. Instead of switching tabs, you describe what you want in plain English and the AI executes it - without ever leaving your editor.

```
You:  "Post 'deployment is live' to #general"
           ↓
   Cursor AI calls slack_post_message
           ↓
   Message appears in Slack instantly
```

---

## Features

### Slack - 10 tools

| Tool | What it does | Example prompt |
|------|-------------|----------------|
| `slack_list_channels` | List all public channels | "List my Slack channels" |
| `slack_post_message` | Post a message to a channel | "Post 'PR ready for review' to #general" |
| `slack_reply_to_thread` | Reply inside a thread | "Reply to thread 1778649674.537119 in #dev: noted" |
| `slack_add_reaction` | Add an emoji reaction | "React with 👍 to message ts 1778649674.537119 in #general" |
| `slack_get_channel_history` | Fetch recent messages | "Show the last 10 messages in #general" |
| `slack_get_thread_replies` | Read all thread replies | "Get all replies to thread 1778649674.537119" |
| `slack_get_users` | List workspace members | "Who are the members of my Slack workspace?" |
| `slack_get_user_profile` | Get one user's profile | "Get the profile for user U0968ECM493" |
| `slack_open_dm` | Open a DM channel | "Open a DM with user U0968ECM493" |
| `slack_post_dm` | Send a direct message | "DM user U0968ECM493: the build is fixed" |

### GitHub - 26 tools (official server)

| Action | Example prompt |
|--------|----------------|
| Search repositories | "Search GitHub repos for user `your-username`" |
| Read file contents | "Show me the README in `owner/repo`" |
| Search code | "Find all files containing 'WebClient' in `owner/repo`" |
| Create an issue | "Open a GitHub issue on `owner/repo` titled 'Add rate limiting'" |
| Create a pull request | "Create a PR from `feature/auth` to `main` in `owner/repo`" |
| Push files | "Push this updated config file to `owner/repo`" |
| Review a PR | "Show the diff and reviews on PR #3 in `owner/repo`" |
| Manage issues | "List open issues in `owner/repo`" |

Full list of GitHub tools: [`search_repositories`](https://www.npmjs.com/package/@modelcontextprotocol/server-github), `get_file_contents`, `create_issue`, `create_pull_request`, `push_files`, `search_code`, `list_commits`, `create_branch`, `fork_repository`, and more.

---

## Why MCP Over a Script?

| Pain point | Without MCP | With MCP |
|------------|-------------|----------|
| Resolving IDs | You copy channel IDs and user IDs manually | The AI resolves names to IDs for you |
| Reusability | One-off scripts, rewritten per task | 36 reusable tools available in every chat session |
| Safety | Scripts can post anywhere | Optional channel allowlist restricts which channels can be written to |
| Secrets | Hard-coded tokens in script files | Secrets live only in `.env`, never visible to Cursor |
| Reliability | An unhandled error crashes everything | Every tool is isolated - failures return structured errors, not crashes |
| Rate limits | Raw 429 errors bubble up | SDK auto-retries up to 3 times before surfacing an error |

---

## Architecture

```
Cursor AI chat
      │
      ├── slack MCP ────► src/index.ts
      │                        │
      │                   loads config, creates WebClient, registers tools
      │                        │
      │                   src/tools/
      │                   ├── channel-tools.ts    (list_channels, get_history, get_thread_replies)
      │                   ├── messaging-tools.ts  (post_message, reply_to_thread, add_reaction)
      │                   ├── user-tools.ts       (get_users, get_user_profile)
      │                   └── dm-tools.ts         (open_dm, post_dm)
      │
      └── github MCP ───► src/github-entry.ts
                               │
                          validates GITHUB_PERSONAL_ACCESS_TOKEN
                               │
                          @modelcontextprotocol/server-github (official)
```

**Every Slack API call is:**
- **Validated** before hitting the network - Zod schemas enforce Slack ID prefixes (`C…`, `U…`, `D…`) and a 40,000-character text limit
- **Timed out** after 10 seconds so a hung call never freezes your editor
- **Retried** automatically on Slack 429 rate-limit responses (up to 3 times)
- **Guarded** by an optional channel allowlist - the AI can only read or write to channels you explicitly approved

---

## Quick Start

> Complete this checklist once. After that, every Cursor chat session has Slack and GitHub tools ready.

**1. Clone and install**

```bash
git clone https://github.com/your-username/mcp_project.git
cd mcp_project
npm install
```

**2. Create a Slack app** - follow [Slack App Setup](#slack-app-setup) to get your `SLACK_BOT_TOKEN` and `SLACK_TEAM_ID`.

**3. Create a GitHub token** - follow [GitHub Token Setup](#github-token-setup) to get your `GITHUB_PERSONAL_ACCESS_TOKEN`.

**4. Configure environment variables**

```bash
cp .env.example .env
# Edit .env and fill in the three required values
```

**5. Build**

```bash
npm run build
```

**6. Connect to Cursor**

The repo ships with `.cursor/mcp.json` pre-configured. Open Cursor, press `Ctrl + Shift + P`, run **Reload Window**. Both servers (`slack` and `github`) will appear under **Cursor Settings → Tools & MCP**.

**7. Test it**

In a Cursor chat, type:
```
List my Slack channels
```

---

## Slack App Setup

1. Go to [api.slack.com/apps](https://api.slack.com/apps) → **Create New App** → **From scratch**
2. Give the app a name (e.g. `Cursor MCP`) and select your workspace
3. Navigate to **OAuth & Permissions** → **Bot Token Scopes** and add:

   | Scope | Required for |
   |-------|-------------|
   | `channels:read` | Listing channels |
   | `channels:history` | Reading messages and thread replies |
   | `channels:join` | Auto-joining a channel when `auto_join: true` is passed |
   | `chat:write` | Posting messages and thread replies |
   | `reactions:write` | Adding emoji reactions |
   | `users:read` | Listing workspace members |
   | `users.profile:read` | Reading individual user profiles |
   | `im:write` | Opening and sending direct messages |

4. Click **Install to Workspace** and approve the permissions
5. Copy the **Bot User OAuth Token** - it starts with `xoxb-`
6. Find your **Team ID** (`T…`) in your workspace URL (`https://app.slack.com/client/T012AB3CD/…`) or under **Settings → About this workspace**

---

## GitHub Token Setup

1. Go to [github.com/settings/tokens](https://github.com/settings/tokens) → **Generate new token (classic)**
2. Give it a descriptive name (e.g. `Cursor MCP`)
3. Select scopes:
   - `repo` - full access to public and private repositories
   - `read:user` - read user profile information (optional)
4. Click **Generate token** and copy the value - it starts with `ghp_`

> The token is only shown once. Paste it into `.env` immediately.

---

## Configuration

Copy the example file and fill in your values. **Never commit `.env` to source control.**

```bash
cp .env.example .env
```

```env
# Required - Slack
SLACK_BOT_TOKEN=xoxb-your-bot-token-here
SLACK_TEAM_ID=T01234567

# Optional - restrict which channels tools can read from or write to
# SLACK_CHANNEL_IDS=C01234567,C76543210

# Required - GitHub
GITHUB_PERSONAL_ACCESS_TOKEN=ghp_your_token_here
```

| Variable | Required | Description |
|----------|----------|-------------|
| `SLACK_BOT_TOKEN` | Yes | Bot token - must start with `xoxb-` |
| `SLACK_TEAM_ID` | Yes | Workspace ID - must start with `T`. Validated on startup to prevent token/workspace mismatches |
| `SLACK_CHANNEL_IDS` | No | Comma-separated list of channel IDs. When set, all channel-scoped tools are restricted to this allowlist |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | Yes | GitHub Personal Access Token - use `repo` scope for private repository access |

---

## Installation & Build

```bash
npm install       # Install dependencies
npm run build     # Compile TypeScript → dist/
```

The compiled output lands in `dist/`. Cursor runs `dist/index.js` (Slack MCP) and `dist/github-entry.js` (GitHub MCP).

After any change to `src/`, re-run `npm run build` before reloading Cursor.

---

## Connecting to Cursor

### Project-level (recommended)

The repository ships with `.cursor/mcp.json` already configured:

```json
{
  "mcpServers": {
    "slack": {
      "command": "node",
      "args": ["${workspaceFolder}/dist/index.js"],
      "cwd": "${workspaceFolder}"
    },
    "github": {
      "command": "node",
      "args": ["${workspaceFolder}/dist/github-entry.js"],
      "cwd": "${workspaceFolder}"
    }
  }
}
```

After `npm run build`, open Cursor and run **Reload Window** (`Ctrl + Shift + P`). Both servers appear under **Cursor Settings → Tools & MCP**.

### Global config (all workspaces)

To make these tools available in every Cursor workspace, add the same block to **`~/.cursor/mcp.json`**, replacing `${workspaceFolder}` with the absolute path to this project:

```json
{
  "mcpServers": {
    "slack": {
      "command": "node",
      "args": ["/absolute/path/to/mcp_project/dist/index.js"],
      "cwd": "/absolute/path/to/mcp_project"
    },
    "github": {
      "command": "node",
      "args": ["/absolute/path/to/mcp_project/dist/github-entry.js"],
      "cwd": "/absolute/path/to/mcp_project"
    }
  }
}
```

---

## Development

| Command | Description |
|---------|-------------|
| `npm run dev` | Run the Slack MCP server directly with `tsx` (no build step) |
| `npm test` | Run all 39 unit tests with Vitest |
| `npm run test:watch` | Run tests in watch mode |
| `npm run typecheck` | TypeScript type check without emitting output |
| `npm run lint` | ESLint across `src/` |
| `npm run build` | Compile TypeScript to `dist/` |

### Test coverage

```
npm test

 Test Files  5 passed (5)
      Tests  39 passed (39)
   Duration  ~650ms
```

| Test file | What it covers |
|-----------|---------------|
| `config.test.ts` | `loadConfig()` - valid and invalid env combinations |
| `mcpResult.test.ts` | `okJson()` and `toolError()` response shapes |
| `slack.test.ts` | `formatSlackError()` - all error variants |
| `utils.test.ts` | `withTimeout()` - resolve, timeout, timer cleanup |
| `tools-shared.test.ts` | `enforceChannelAllowlist()` - allowlist logic |

Schemas are tested via `utils.test.ts` (imports from `slack-schemas.ts`): channel ID prefix validation, user ID prefix validation, message text length limits, and timestamp format.

---

## Project Structure

```
mcp_project/
├── src/
│   ├── index.ts               # Slack MCP entry point
│   ├── constants.ts           # SERVER_NAME / SERVER_VERSION (single source of truth)
│   ├── config.ts              # Zod-validated environment variable loading
│   ├── slack.ts               # WebClient factory, auth validation, error formatter
│   ├── slack-schemas.ts       # Shared Zod primitives (channelId, userId, messageText, threadTs)
│   ├── mcpResult.ts           # Typed okJson() / toolError() MCP response helpers
│   ├── utils.ts               # withTimeout() + SLACK_API_TIMEOUT_MS constant
│   ├── github-entry.ts        # GitHub MCP entry point - validates token, starts official server
│   ├── tools/
│   │   ├── index.ts           # Barrel - composes all domain tool registrations
│   │   ├── shared.ts          # ToolContext type + AllowlistError + enforceChannelAllowlist
│   │   ├── channel-tools.ts   # slack_list_channels, slack_get_channel_history, slack_get_thread_replies
│   │   ├── messaging-tools.ts # slack_post_message, slack_reply_to_thread, slack_add_reaction
│   │   ├── user-tools.ts      # slack_get_users, slack_get_user_profile
│   │   └── dm-tools.ts        # slack_open_dm, slack_post_dm
│   └── __tests__/
│       ├── config.test.ts
│       ├── mcpResult.test.ts
│       ├── slack.test.ts
│       ├── tools-shared.test.ts
│       └── utils.test.ts
├── .cursor/
│   └── mcp.json               # Cursor MCP server configuration
├── .env.example               # Environment variable template (safe to commit)
├── eslint.config.js           # ESLint flat config with typescript-eslint
├── vitest.config.ts           # Vitest test runner configuration
├── tsconfig.json              # TypeScript compiler options
└── package.json
```

---

## Security

| Concern | How it is handled |
|---------|------------------|
| Token storage | `.env` is in `.gitignore` - tokens are never committed to source control |
| Channel scope | `SLACK_CHANNEL_IDS` allowlist prevents the AI from reading or writing to any channel not explicitly listed |
| Auto-join opt-in | `slack_post_message` will **not** join a channel silently - `auto_join` defaults to `false` |
| GitHub token | Loaded from `.env` by `github-entry.ts` and injected into the official server's environment - never written to disk or logged |
| Startup validation | `auth.test()` runs on every startup - a wrong token or mismatched workspace ID causes an immediate, clear failure message |
| Input validation | All tool inputs are validated by Zod before any network call - malformed IDs are rejected with a human-readable error |

### Known accepted risk: `@modelcontextprotocol/server-github`

This package is deprecated on npm (frozen at `2025.4.8`, no future releases) and bundles an old,
vulnerable nested `@modelcontextprotocol/sdk` (DNS rebinding protection not on by default;
transitively pulls a vulnerable `@hono/node-server`). Both flagged issues only affect the SDK's
HTTP/SSE transport. This project never uses it - `github-entry.ts` and `index.ts` both run the
official server over `StdioServerTransport` only, so the vulnerable code path is never reached.
Risk is accepted rather than fixed because the only real fix (migrating to GitHub's hosted MCP
server) would change the auth flow and entry point. Re-evaluate if this project ever adds an
HTTP-based transport.

---

## Contributing

1. Fork the repository and create a branch: `git checkout -b feat/your-feature`
2. Make your changes and add tests where applicable
3. Run the full check suite before opening a PR:

   ```bash
   npm run typecheck && npm test && npm run lint && npm run build
   ```

4. Open a pull request with a clear description of what changed and why

---

