import { describe, expect, it } from "vitest";
import { monthGrid, toKey } from "../lib/calendar";

describe("monthGrid", () => {
  it("starts on the Sunday before the 1st", () => {
    const g = monthGrid(2026, 11); // Dec 2026, 1st is a Tuesday
    expect(toKey(g[0]!)).toBe("2026-11-29");
    expect(g[0]!.getDay()).toBe(0);
    expect(toKey(g[2]!)).toBe("2026-12-01");
  });
  it("handles leap February", () => {
    const keys = monthGrid(2028, 1).map(toKey);
    expect(keys).toContain("2028-02-29");
  });
});
