import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Bell, ChevronLeft, ChevronRight, Plus, Settings } from "lucide-react";
import { SettingsSheet } from "@/components/SettingsSheet";
import { applyAppearance, readAppearance, APPEARANCE_KEY, DEFAULT_APPEARANCE, type Appearance } from "@/lib/appearance";
import { offsetFor, readOffset, writeOffset } from "@/lib/clock";
import { desktop } from "@/lib/desktop";
import { findDue } from "@/lib/reminders";
import { EventDialog } from "@/components/EventDialog";
import { monthGrid, sortEvents, toKey, type CalEvent } from "@/lib/calendar";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Calendar" },
      { name: "description", content: "A quiet, minimalist monthly calendar." },
      { property: "og:title", content: "Calendar" },
      { property: "og:description", content: "A quiet, minimalist monthly calendar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const STORAGE = "calendar.events.v1";
const DISMISSED = "calendar.dismissed.v1";

function fmtTime(t: string) {
  const [h = 0, m = 0] = t.split(":").map(Number);
  const d = new Date(2000, 0, 1, h, m);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function Index() {
  const [offset, setOffset] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const today = useMemo(() => new Date(now), [now]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [appearance, setAppearance] = useState<Appearance>(DEFAULT_APPEARANCE);
  const [view, setView] = useState(() => ({ y: today.getFullYear(), m: today.getMonth() }));
  const [dir, setDir] = useState(0);
  const [selected, setSelected] = useState(() => toKey(today));
  const [events, setEvents] = useState<CalEvent[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [dialog, setDialog] = useState<{ open: boolean; event: CalEvent | null }>({ open: false, event: null });

  useEffect(() => {
    const off = readOffset();
    setOffset(off);
    setNow(Date.now() + off);
    const app = readAppearance();
    setAppearance(app);
    if (localStorage.getItem(APPEARANCE_KEY)) applyAppearance(app);
    try {
      const raw = localStorage.getItem(STORAGE);
      if (raw) setEvents(JSON.parse(raw) as CalEvent[]);
    } catch { /* ignore */ }
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE, JSON.stringify(events));
    desktop()?.syncEvents(events);
  }, [events, loaded]);

  const [dismissed, setDismissed] = useState<string[]>([]);
  useEffect(() => {
    try { setDismissed(JSON.parse(localStorage.getItem(DISMISSED) ?? "[]") as string[]); } catch { /* ignore */ }
    const t = setInterval(() => setNow(Date.now() + offset), 1000);
    return () => clearInterval(t);
  }, [offset]);
  const ringing = useMemo(() => {
    if (!loaded) return null;
    return findDue(events, dismissed, now);
  }, [events, dismissed, now, loaded]);
  const ringingId = ringing?.id;
  useEffect(() => {
    if (!ringing) return;
    const bridge = desktop();
    bridge?.notify(ringing.title, `It's time · ${fmtTime(ringing.time)}`);
    bridge?.showAlarm(ringing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ringingId]);

  const setClock = (target: Date | null) => {
    const off = target ? offsetFor(target) : 0;
    writeOffset(off);
    setOffset(off);
    const t = new Date(Date.now() + off);
    setNow(t.getTime());
    setView({ y: t.getFullYear(), m: t.getMonth() });
    setSelected(toKey(t));
  };
  const changeAppearance = (a: Appearance) => {
    setAppearance(a);
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(a));
    applyAppearance(a);
  };
  const dismiss = (id: string) => {
    const next = [...dismissed, id];
    setDismissed(next);
    localStorage.setItem(DISMISSED, JSON.stringify(next));
    desktop()?.alarmDismissed();
  };

  const days = useMemo(() => monthGrid(view.y, view.m), [view]);
  const byDate = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const e of sortEvents(events)) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [events]);

  const todayKey = toKey(today);
  const isCurrentMonth = view.y === today.getFullYear() && view.m === today.getMonth();
  const monthName = new Date(view.y, view.m, 1).toLocaleDateString(undefined, { month: "long" });

  const shift = (n: number) => {
    setDir(n);
    setView((v) => {
      const d = new Date(v.y, v.m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });
  };
  const goToday = () => {
    const cur = view.y * 12 + view.m;
    const t = today.getFullYear() * 12 + today.getMonth();
    setDir(Math.sign(t - cur));
    setView({ y: today.getFullYear(), m: today.getMonth() });
    setSelected(todayKey);
  };

  const save = (e: CalEvent) => {
    if (dismissed.includes(e.id)) {
      const next = dismissed.filter((x) => x !== e.id);
      setDismissed(next);
      localStorage.setItem(DISMISSED, JSON.stringify(next));
    }
    setEvents((list) => [...list.filter((x) => x.id !== e.id), e]);
    setSelected(e.date);
    setDialog({ open: false, event: null });
  };
  const remove = (id: string) => {
    setEvents((list) => list.filter((x) => x.id !== id));
    setDialog({ open: false, event: null });
  };

  const iconBtn = "grid size-9 place-items-center rounded-full text-foreground transition hover:bg-secondary active:scale-95";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-10 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 sm:px-10">
          <div className="flex min-w-0 items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight transition-colors sm:text-3xl">
              <span className={isCurrentMonth ? "text-highlight" : ""}>{monthName}</span>{" "}
              <span className="font-normal text-muted-foreground">{view.y}</span>
            </h1>
            {isCurrentMonth && (
              <span className="hidden rounded-full bg-highlight-soft px-3 py-1 text-xs font-medium text-highlight animate-in fade-in zoom-in-90 sm:inline">
                ✨ This month
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            <button
              aria-label="Current time"
              onClick={() => setSettingsOpen(true)}
              className="mr-3 hidden text-right leading-tight transition hover:opacity-70 md:block"
            >
              <span className="block text-sm font-semibold tabular-nums">
                {today.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })}
              </span>
              <span className="block text-xs text-muted-foreground">
                {today.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
              </span>
            </button>
            <button onClick={goToday} className="mr-2 rounded-full border border-border px-4 py-1.5 text-sm font-medium transition hover:bg-secondary active:scale-95">
              Today
            </button>
            <button aria-label="Previous month" onClick={() => shift(-1)} className={iconBtn}><ChevronLeft className="size-5" strokeWidth={1.5} /></button>
            <button aria-label="Next month" onClick={() => shift(1)} className={iconBtn}><ChevronRight className="size-5" strokeWidth={1.5} /></button>
            <button aria-label="Settings" onClick={() => setSettingsOpen(true)} className={iconBtn}><Settings className="size-[18px]" strokeWidth={1.5} /></button>
            <button aria-label="New event" onClick={() => setDialog({ open: true, event: null })} className="ml-2 grid size-9 place-items-center rounded-full bg-primary text-primary-foreground transition hover:opacity-85 active:scale-95">
              <Plus className="size-5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 sm:px-10">
        <div className="grid grid-cols-7 pb-3">
          {WEEKDAYS.map((d) => (
            <div key={d} className="px-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">{d}</div>
          ))}
        </div>
        <div
          key={`${view.y}-${view.m}`}
          className={`grid grid-cols-7 overflow-hidden rounded-2xl border bg-card animate-month transition-shadow ${isCurrentMonth ? "border-highlight/40 shadow-[0_0_0_4px_var(--highlight-soft)]" : "border-border"}`}
          style={{ ["--slide" as string]: `${dir * 16}px` }}
        >
          {days.map((d, i) => {
            const key = toKey(d);
            const inMonth = d.getMonth() === view.m;
            const isToday = key === todayKey;
            const isSel = key === selected;
            const list = byDate.get(key) ?? [];
            return (
              <div
                key={key}
                role="button"
                tabIndex={0}
                aria-label={d.toDateString()}
                onClick={() => setSelected(key)}
                onDoubleClick={() => { setSelected(key); setDialog({ open: true, event: null }); }}
                onKeyDown={(e) => { if (e.key === "Enter") setSelected(key); }}
                className={`group relative min-h-24 cursor-pointer border-border p-2 text-left transition-colors sm:min-h-32 sm:p-3 ${i % 7 !== 6 ? "border-r" : ""} ${i < 35 ? "border-b" : ""} ${isToday ? "bg-highlight-soft" : isSel ? "bg-secondary" : "hover:bg-secondary/60"} ${isToday && isSel ? "ring-2 ring-inset ring-highlight/50" : ""}`}
              >
                <span className={`inline-grid size-7 place-items-center rounded-full text-sm transition ${isToday ? "bg-highlight font-semibold text-primary-foreground shadow-md" : inMonth ? "text-foreground" : "text-muted-foreground/50"}`}>
                  {d.getDate()}
                </span>
                {isToday && <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wider text-highlight">Today</span>}
                <div className="mt-1 space-y-1">
                  {list.slice(0, 3).map((ev) => (
                    <button
                      key={ev.id}
                      onClick={(e) => { e.stopPropagation(); setSelected(key); setDialog({ open: true, event: ev }); }}
                      className="flex w-full min-w-0 items-center gap-1.5 rounded-md px-1.5 py-0.5 text-left text-xs transition hover:bg-background animate-in fade-in"
                    >
                      <span className="size-1.5 shrink-0 rounded-full bg-foreground" />
                      <span className="hidden shrink-0 text-muted-foreground sm:inline">{fmtTime(ev.time)}</span>
                      <span className="truncate font-medium">{ev.title}</span>
                    </button>
                  ))}
                  {list.length > 3 && <div className="px-1.5 text-xs text-muted-foreground">+{list.length - 3} more</div>}
                </div>
              </div>
            );
          })}
        </div>

        <SelectedDay
          dateKey={selected}
          events={byDate.get(selected) ?? []}
          onAdd={() => setDialog({ open: true, event: null })}
          onOpen={(ev) => setDialog({ open: true, event: ev })}
        />
      </main>

      {ringing && (
        <div role="alertdialog" aria-label="Event alarm" className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-6 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-sm rounded-3xl bg-card p-10 text-center shadow-soft animate-in zoom-in-90 duration-300">
            <div className="mx-auto grid size-16 place-items-center rounded-full bg-highlight-soft text-highlight">
              <Bell className="size-8 animate-ring" strokeWidth={1.75} />
            </div>
            <p className="mt-6 text-sm font-medium uppercase tracking-widest text-muted-foreground">It's time</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">{ringing.title}</h2>
            <p className="mt-1 text-muted-foreground">{fmtTime(ringing.time)}</p>
            <button autoFocus onClick={() => dismiss(ringing.id)} className="mt-8 w-full rounded-full bg-primary py-3 text-sm font-medium text-primary-foreground transition hover:opacity-85 active:scale-[0.97]">
              Dismiss
            </button>
          </div>
        </div>
      )}

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        now={now}
        offset={offset}
        onSetClock={setClock}
        appearance={appearance}
        onAppearance={changeAppearance}
      />

      <EventDialog
        open={dialog.open}
        onOpenChange={(o) => setDialog((s) => ({ ...s, open: o }))}
        initial={dialog.event}
        defaultDate={selected}
        onSave={save}
        onDelete={remove}
      />
    </div>
  );
}

function SelectedDay({ dateKey, events, onAdd, onOpen }: { dateKey: string; events: CalEvent[]; onAdd: () => void; onOpen: (e: CalEvent) => void }) {
  const [y = 0, m = 1, d = 1] = dateKey.split("-").map(Number);
  const label = new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return (
    <section key={dateKey} className="mt-12 animate-in fade-in slide-in-from-bottom-1 duration-300">
      <h2 className="text-lg font-semibold tracking-tight">{label}</h2>
      {events.length === 0 ? (
        <button onClick={onAdd} className="mt-3 text-sm text-muted-foreground transition hover:text-foreground">
          No events. Add one →
        </button>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {events.map((ev) => (
            <li key={ev.id}>
              <button onClick={() => onOpen(ev)} className="grid w-full grid-cols-[5rem_minmax(0,1fr)] items-center py-4 text-left transition hover:opacity-70">
                <span className="text-sm text-muted-foreground">{fmtTime(ev.time)}</span>
                <span className="truncate font-medium">{ev.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
