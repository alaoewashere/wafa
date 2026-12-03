import { describe, it, expect } from "vitest";
import { dayKey, weekCounts } from "../lib/time";
describe("workspace calendar boundaries", () => {
  it("uses Istanbul midnight rather than browser/UTC day", () => {
    expect(dayKey("2026-12-02T21:00:00Z", "Europe/Istanbul")).toBe(
      "2026-12-03",
    );
    expect(dayKey("2026-12-02T20:59:59Z", "Europe/Istanbul")).toBe(
      "2026-12-02",
    );
  });
  it("groups seven calendar days in chosen zone", () => {
    const days = weekCounts(
      [
        { kind: "stamp", created_at: "2026-12-02T21:00:00Z" },
        { kind: "redeem", created_at: "2026-12-02T22:00:00Z" },
      ],
      "Europe/Istanbul",
      new Date("2026-12-03T01:00:00Z"),
    );
    expect(days).toHaveLength(7);
    expect(days[6]).toEqual({ day: "2026-12-03", count: 1 });
  });
  it("supports DST zones without shifting calendar keys", () => {
    expect(dayKey("2026-03-08T07:00:00Z", "America/New_York")).toBe(
      "2026-03-08",
    );
  });
});
it("compensating undo removes the original stamp from counts", () => {
  const days = weekCounts(
    [
      { id: "one", kind: "stamp", created_at: "2026-12-03T01:00:00Z" },
      { reference_id: "one", kind: "undo", created_at: "2026-12-03T01:00:30Z" },
    ],
    "Europe/Istanbul",
    new Date("2026-12-03T02:00:00Z"),
  );
  expect(days[6].count).toBe(0);
});
