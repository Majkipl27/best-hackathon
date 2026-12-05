import { describe, expect, it } from "vitest";

import { detectSeriousTopic } from "../safety";
import { ORDINARY, SERIOUS } from "../test-sentences";

/**
 * Threshold test set (PROJECT.md §5.2, milestone M3): serious situations end the interview,
 * mere mentions don't. The sentences live in lib/ai/test-sentences.ts (also used by ai:smoke).
 */

const serious = SERIOUS.map((c) => [c.text, c.topic, c.immediateDanger] as const);
const ordinary = ORDINARY;

describe("detectSeriousTopic", () => {
  it.each(serious)("serious: %s", (text, topic, danger) => {
    expect(detectSeriousTopic(text)).toEqual({ topic, immediateDanger: danger });
  });

  it.each(ordinary)("ordinary: %s", (text) => {
    expect(detectSeriousTopic(text)).toBeNull();
  });
});
