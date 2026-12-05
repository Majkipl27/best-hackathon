import { describe, expect, it } from "vitest";

import { isWorkingTime, responseDeadline } from "./hours";

// December 2026: Warsaw = UTC+1. 2026-12-03 is a Thursday.
const at = (isoUtc: string) => new Date(isoUtc);

describe("isWorkingTime (default Mon–Fri 09–17 Warsaw)", () => {
  it("is open on a weekday afternoon", () => {
    expect(isWorkingTime(at("2026-12-03T13:00:00Z"))).toBe(true); // Thu 14:00
  });
  it("is closed in the evening and at the weekend", () => {
    expect(isWorkingTime(at("2026-12-03T17:30:00Z"))).toBe(false); // Thu 18:30
    expect(isWorkingTime(at("2026-12-05T10:00:00Z"))).toBe(false); // Sat 11:00
  });
  it("closes at 17:00 sharp", () => {
    expect(isWorkingTime(at("2026-12-03T15:59:00Z"))).toBe(true); // 16:59
    expect(isWorkingTime(at("2026-12-03T16:00:00Z"))).toBe(false); // 17:00
  });
});

describe("responseDeadline", () => {
  it("keeps a deadline that falls in working hours", () => {
    // Thu 10:00 + 24 h = Fri 10:00
    expect(responseDeadline(at("2026-12-03T09:00:00Z"), 24, null).toISOString()).toBe(
      "2026-12-04T09:00:00.000Z",
    );
  });
  it("moves a weekend deadline to Monday closing time", () => {
    // Fri 10:00 + 24 h = Sat 10:00 → Mon 17:00
    expect(responseDeadline(at("2026-12-04T09:00:00Z"), 24, null).toISOString()).toBe(
      "2026-12-07T16:00:00.000Z",
    );
  });
  it("moves an evening deadline to the end of the next working day", () => {
    // Tue 18:00 + 24 h = Wed 18:00 → Thu 17:00
    expect(responseDeadline(at("2026-12-01T17:00:00Z"), 24, null).toISOString()).toBe(
      "2026-12-03T16:00:00.000Z",
    );
  });
  it("uses the organization's own hours", () => {
    const hours = { sat: ["10:00", "14:00"] as [string, string] };
    // Fri 10:00 + 24 h = Sat 10:00, open on Saturdays → stays
    expect(responseDeadline(at("2026-12-04T09:00:00Z"), 24, hours).toISOString()).toBe(
      "2026-12-05T09:00:00.000Z",
    );
  });
  it("lands on the closing minute even when the request had seconds", () => {
    // Sat 19:56:37 + 24 h → Mon 17:00:00
    expect(responseDeadline(at("2026-12-05T18:56:37.087Z"), 24, null).toISOString()).toBe(
      "2026-12-07T16:00:00.000Z",
    );
  });
});
