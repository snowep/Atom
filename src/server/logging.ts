export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogFields = Record<string, string | number | boolean | null | undefined>;

function normalizeError(error: unknown): { errorName: string; errorMessage: string } {
  if (error instanceof Error) {
    return { errorName: error.name, errorMessage: error.message };
  }
  return {
    errorName: "UnknownError",
    errorMessage: typeof error === "string" ? error : "An unknown error occurred.",
  };
}

/** Emit one-line JSON logs suitable for local diagnostics and future log ingestion. */
export function logEvent(
  level: LogLevel,
  event: string,
  fields: LogFields = {},
  error?: unknown,
): void {
  const record: Record<string, unknown> = {
    timestamp: new Date().toISOString(),
    level,
    application: "atom",
    event,
    ...fields,
  };

  if (error !== undefined) Object.assign(record, normalizeError(error));

  const line = JSON.stringify(record);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else if (level === "debug") console.debug(line);
  else console.info(line);
}
