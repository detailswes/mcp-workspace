/** Hard ceiling for every outbound Slack API call (milliseconds). */
export const SLACK_API_TIMEOUT_MS = 10_000;

/**
 * Races `promise` against a hard deadline. Rejects with a descriptive error
 * if the call has not resolved within `ms` milliseconds.
 *
 * The rejection message intentionally includes the `label` so callers can
 * identify which API method timed out without inspecting a stack trace.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  label: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`Slack API call '${label}' timed out after ${ms}ms`)),
      ms,
    );
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
