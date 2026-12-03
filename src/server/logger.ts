type Level = "info" | "warn" | "error";

function write(level: Level, message: string, context: Record<string, unknown> = {}) {
  const entry = JSON.stringify({ time: new Date().toISOString(), level, message, ...context });
  if (level === "error") console.error(entry);
  else if (level === "warn") console.warn(entry);
  else console.log(entry);
}

export const logger = {
  info: (message: string, context?: Record<string, unknown>) => write("info", message, context),
  warn: (message: string, context?: Record<string, unknown>) => write("warn", message, context),
  error: (message: string, context?: Record<string, unknown>) => write("error", message, context),
};
