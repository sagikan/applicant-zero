import { describe, expect, it } from "vitest";
import { ghostHint, isFreshJob, tipShift } from "../jobInfo";

const NOW = new Date("2026-11-02T12:00:00Z").getTime();
const HOUR = 60 * 60 * 1000;
const FOUND = { state: "new", source: "search", created_at: new Date(NOW - 2 * HOUR).toISOString() };
const LISTED = { state: "new", listed_since: "2026-10-30", reposts: 0 };

describe("isFreshJob", () => {
  it("accepts a new search result found within the last day", () => {
    expect(isFreshJob(FOUND, NOW)).toBe(true);
  });

  it.each([
    ["found a day or more ago", { created_at: new Date(NOW - 24 * HOUR).toISOString() }],
    ["already applied to", { state: "applied" }],
    ["added by hand", { source: "manual" }]
  ])("rejects a job %s", (_, change) => {
    expect(isFreshJob({ ...FOUND, ...change }, NOW)).toBe(false);
  });
});

describe("ghostHint", () => {
  it.each([
    ["listed for 60 days or more", { listed_since: "2026-09-03" }, "Possible ghost job: open for 8 weeks"],
    ["re-posted once", { reposts: 1 }, "Possible ghost job: re-posted once"],
    ["re-posted twice", { reposts: 2 }, "Possible ghost job: re-posted twice"],
    ["re-posted more often", { reposts: 4 }, "Possible ghost job: re-posted 4 times"],
    ["listed long and re-posted", { listed_since: "2026-08-01", reposts: 1 }, "Possible ghost job: open for 13 weeks, re-posted once"]
  ])("explains a job %s", (_, change, hint) => {
    expect(ghostHint({ ...LISTED, ...change }, NOW)).toBe(hint);
  });

  it.each([
    ["listed for under 60 days", {}],
    ["with no known listing date", { listed_since: null, reposts: undefined }],
    ["already applied to", { state: "applied", listed_since: "2026-08-01", reposts: 3 }]
  ])("returns null for a job %s", (_, change) => {
    expect(ghostHint({ ...LISTED, ...change }, NOW)).toBeNull();
  });
});

describe("tipShift", () => {
  it.each([
    ["inside the bounds", { left: 50, right: 250 }, 0],
    ["past the left edge", { left: -40, right: 160 }, 48],
    ["past the right edge", { left: 150, right: 330 }, -38],
    ["wider than the bounds", { left: -20, right: 340 }, 28]
  ])("moves a tip %s", (_, tip, shift) => {
    expect(tipShift(tip, { left: 0, right: 300 })).toBe(shift);
  });
});
