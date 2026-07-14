/** Self-ticking scheduler — the app doesn't depend on an external cron to
 *  publish reveals or send reminders on time. An outside cron hitting
 *  /api/cron still works (tick is idempotent); this just guarantees a
 *  heartbeat whenever the server itself is running. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const { tick } = await import("@/lib/services");
  const run = async () => {
    try {
      await tick();
    } catch (e) {
      console.error("[tick]", e);
    }
  };
  setInterval(run, 60_000);
  // first pass shortly after boot, once the server is warm
  setTimeout(run, 5_000);
}
