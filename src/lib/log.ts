/** Structured logging + a single error-capture seam.
 *
 *  Everything used to be bare console.error, which means failures — especially
 *  the fire-and-forget notification path — vanished. This gives one typed
 *  entry point that emits JSON lines (parseable by any log drain) and one
 *  `captureError` hook where Sentry/Datadog drops in later with zero call-site
 *  changes: set the global sink once, every existing call reports. */

type Level = "debug" | "info" | "warn" | "error";
type Fields = Record<string, unknown>;

/** Optional external sink (e.g. Sentry). Wire once at boot:
 *  `setErrorSink((e, ctx) => Sentry.captureException(e, { extra: ctx }))`. */
let errorSink: ((err: unknown, context?: Fields) => void) | null = null;
export function setErrorSink(fn: (err: unknown, context?: Fields) => void) {
  errorSink = fn;
}

function emit(level: Level, msg: string, fields?: Fields) {
  const line = JSON.stringify({
    t: new Date().toISOString(),
    level,
    msg,
    ...fields,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  debug: (msg: string, fields?: Fields) => emit("debug", msg, fields),
  info: (msg: string, fields?: Fields) => emit("info", msg, fields),
  warn: (msg: string, fields?: Fields) => emit("warn", msg, fields),
  error: (msg: string, fields?: Fields) => emit("error", msg, fields),
};

/** The one way errors are reported. Logs structurally AND forwards to the
 *  external sink if one is wired. Never throws. */
export function captureError(err: unknown, context?: Fields) {
  const e = err instanceof Error ? err : new Error(String(err));
  emit("error", e.message, { ...context, stack: e.stack });
  try {
    errorSink?.(e, context);
  } catch {
    /* a broken sink must never break the caller */
  }
}
