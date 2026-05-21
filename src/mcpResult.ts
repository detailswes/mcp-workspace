import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export function okJson(data: unknown): CallToolResult {
  // Primitives are not valid structuredContent objects — wrap them so the cast is always safe.
  const structured =
    typeof data === "object" && data !== null
      ? (data as Record<string, unknown>)
      : { value: data };

  return {
    structuredContent: structured,
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function toolError(message: string): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: message }],
  };
}
