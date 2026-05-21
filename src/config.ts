import * as z from "zod";

const channelIdListSchema = z
  .string()
  .trim()
  .optional()
  .transform((raw) => {
    if (!raw) return null;
    const ids = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    return ids.length ? new Set(ids) : null;
  });

const envSchema = z.object({
  SLACK_BOT_TOKEN: z
    .string()
    .min(1)
    .refine((v) => v.startsWith("xoxb-"), "must start with xoxb-"),
  SLACK_TEAM_ID: z
    .string()
    .min(1)
    .refine((v) => v.startsWith("T"), "must start with T"),
  SLACK_CHANNEL_IDS: channelIdListSchema,
});

export type AppConfig = {
  slack: {
    botToken: string;
    teamId: string;
    channelAllowlist: Set<string> | null;
  };
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".") || "env"}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  return {
    slack: {
      botToken: parsed.data.SLACK_BOT_TOKEN,
      teamId: parsed.data.SLACK_TEAM_ID,
      channelAllowlist: parsed.data.SLACK_CHANNEL_IDS,
    },
  };
}
