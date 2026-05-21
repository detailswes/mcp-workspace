import { WebClient } from "@slack/web-api";

/**
 * Extracts a human-readable message from an unknown Slack SDK error.
 * The SDK wraps HTTP errors in `{ data: { error, response_metadata } }`.
 */
export function formatSlackError(err: unknown): string {
  if (err && typeof err === "object" && "data" in err) {
    const data = (err as { data?: { error?: string; response_metadata?: unknown } }).data;
    if (data?.error) {
      const meta = data.response_metadata ? ` ${JSON.stringify(data.response_metadata)}` : "";
      return `${data.error}${meta}`;
    }
  }
  if (err instanceof Error) return err.message;
  return String(err);
}

/**
 * Creates and validates a Slack WebClient.
 * Performs `auth.test` on startup to fail fast when credentials are wrong
 * and to confirm the token belongs to the expected workspace.
 */
export async function createSlackClient(opts: {
  botToken: string;
  expectedTeamId: string;
}): Promise<WebClient> {
  const client = new WebClient(opts.botToken, {
    retryConfig: { retries: 3 },
  });

  const auth = await client.auth.test();
  if (!auth.ok || !auth.team_id) {
    throw new Error(`Slack auth.test failed: ${auth.error ?? "unknown_error"}`);
  }
  if (auth.team_id !== opts.expectedTeamId) {
    throw new Error(
      `SLACK_TEAM_ID mismatch: expected ${opts.expectedTeamId}, got ${auth.team_id}.`,
    );
  }

  console.error(`[slack] authenticated as ${auth.user} (team: ${auth.team})`);
  return client;
}
