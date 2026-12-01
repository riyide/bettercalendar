import { describe, expect, it } from "vitest";
import { findDue } from "../lib/reminders";

const ev = { id: "a", title: "x", date: "2026-12-01", time: "10:00" };
const at = (h: number, m: number) => new Date(2026, 11, 1, h, m).getTime();

describe("findDue", () => {
  it("rings once the time arrives", () => {
    expect(findDue([ev], [], at(9, 59))).toBeNull();
    expect(findDue([ev], [], at(10, 0))?.id).toBe("a");
  });
  it("stops after an hour or once dismissed", () => {
    expect(findDue([ev], [], at(11, 0))).toBeNull();
    expect(findDue([ev], ["a"], at(10, 5))).toBeNull();
  });
});
