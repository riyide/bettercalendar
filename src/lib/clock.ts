/** App clock = real time + a user-chosen offset (Settings → Date & time). */
export const CLOCK_KEY = "calendar.clockOffset.v1";

export function readOffset(): number {
  const n = Number(localStorage.getItem(CLOCK_KEY) ?? 0);
  return Number.isFinite(n) ? n : 0;
}
export function writeOffset(ms: number) {
  if (ms === 0) localStorage.removeItem(CLOCK_KEY);
  else localStorage.setItem(CLOCK_KEY, String(ms));
}
export function offsetFor(target: Date, realNow = Date.now()): number {
  return target.getTime() - realNow;
}
