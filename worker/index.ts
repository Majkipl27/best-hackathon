import "dotenv/config";

import { jobs, type Job } from "./jobs";

/**
 * Worker: `pnpm worker`. A plain interval loop, one run of a job at a time.
 * A failing job is logged and retried on its next tick; it never stops the worker.
 */
const running = new Set<string>();

async function tick(job: Job) {
  if (running.has(job.name)) return;
  running.add(job.name);
  const started = Date.now();
  try {
    await job.run();
    console.log(`[worker] ${job.name} ok in ${Date.now() - started} ms`);
  } catch (err) {
    console.error(`[worker] ${job.name} failed`, err);
  } finally {
    running.delete(job.name);
  }
}

const timers = jobs.map((job) => {
  void tick(job);
  return setInterval(() => void tick(job), job.everyMs);
});

console.log(
  `[worker] started with ${jobs.length} job(s): ${jobs.map((j) => j.name).join(", ") || "none"}`,
);
// Keep the process alive even with an empty registry.
const heartbeat = setInterval(() => {}, 60_000);

function shutdown() {
  console.log("[worker] stopping");
  timers.forEach(clearInterval);
  clearInterval(heartbeat);
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
