import type { CalEvent } from "./calendar";

export const ALARM_WINDOW_MS = 60 * 60 * 1000;

export function dueTime(e: CalEvent): number {
  const [y = 0, mo = 1, d = 1] = e.date.split("-").map(Number);
  const [h = 0, mi = 0] = e.time.split(":").map(Number);
  return new Date(y, mo - 1, d, h, mi).getTime();
}

/** Earliest event that is due (within the last hour) and not dismissed. */
export function findDue(events: CalEvent[], dismissed: string[], now: number): CalEvent | null {
  return (
    [...events]
      .sort((a, b) => dueTime(a) - dueTime(b))
      .find((e) => {
        const due = dueTime(e);
        return !dismissed.includes(e.id) && due <= now && now - due < ALARM_WINDOW_MS;
      }) ?? null
  );
}
