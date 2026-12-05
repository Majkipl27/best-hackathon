import { createHash } from "node:crypto";

/** Stable UUID (v5 layout) from a namespace and a readable seed key, e.g. ("person", "halina"). */
export function seedId(namespace: string, key: string): string {
  const h = createHash("sha1").update(`pomozesz:${namespace}:${key}`).digest();
  h[6] = (h[6] & 0x0f) | 0x50; // version 5
  h[8] = (h[8] & 0x3f) | 0x80; // RFC 4122 variant
  const hex = h.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** Deterministic PRNG (mulberry32) seeded from a string, so fuzzed points are the same every seed. */
export function seededRandom(seed: string): () => number {
  let a = createHash("sha1").update(seed).digest().readUInt32LE(0);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Local date `day` days from `now` at "HH:MM". */
export function atDay(now: Date, day: number, time = "12:00"): Date {
  const [h, m] = time.split(":").map(Number);
  const d = new Date(now);
  d.setDate(d.getDate() + day);
  d.setHours(h, m, 0, 0);
  return d;
}

export function daysAgo(now: Date, days: number): Date {
  return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
}
