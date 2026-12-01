export type CalEvent = { id: string; title: string; date: string; time: string };

/** 42 dates (6 weeks) starting on the Sunday on/before the 1st of the month. */
export function monthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const start = new Date(year, month, 1 - first.getDay());
  return Array.from({ length: 42 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

export function toKey(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function sortEvents(list: CalEvent[]): CalEvent[] {
  return [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}
