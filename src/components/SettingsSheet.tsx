import { useEffect, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { DEFAULT_APPEARANCE, type Appearance } from "@/lib/appearance";
import { desktop } from "@/lib/desktop";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  now: number;
  offset: number;
  onSetClock: (target: Date | null) => void;
  appearance: Appearance;
  onAppearance: (a: Appearance) => void;
};

const pad = (n: number) => String(n).padStart(2, "0");
const label = "text-xs font-medium uppercase tracking-wider text-muted-foreground";
const field = "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground outline-hidden focus:border-foreground/40";

export function SettingsSheet({ open, onOpenChange, now, offset, onSetClock, appearance, onAppearance }: Props) {
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [launch, setLaunch] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return;
    const d = new Date(now);
    setDate(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`);
    setTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
    void desktop()?.getLaunchAtLogin().then(setLaunch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const colors: { key: keyof Appearance; name: string }[] = [
    { key: "accent", name: "Accent" },
    { key: "background", name: "Background" },
    { key: "text", name: "Text" },
    { key: "border", name: "Borders" },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto border-border bg-card p-8 sm:max-w-sm">
        <SheetHeader className="p-0">
          <SheetTitle className="text-xl font-semibold tracking-tight">Settings</SheetTitle>
        </SheetHeader>

        <section className="mt-8 space-y-4">
          <h3 className={label}>Date &amp; time</h3>
          <p className="text-3xl font-semibold tabular-nums tracking-tight">
            {new Date(now).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit", second: "2-digit" })}
          </p>
          <p className="-mt-3 text-sm text-muted-foreground">
            {new Date(now).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
            {offset !== 0 && " · custom"}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <input aria-label="Set date" type="date" className={field} value={date} onChange={(e) => setDate(e.target.value)} />
            <input aria-label="Set time" type="time" className={field} value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
                const [h = 0, mi = 0] = time.split(":").map(Number);
                if (date && time) onSetClock(new Date(y, m - 1, d, h, mi));
              }}
              className="rounded-full bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:opacity-85 active:scale-[0.97]"
            >
              Apply
            </button>
            {offset !== 0 && (
              <button onClick={() => onSetClock(null)} className="rounded-full border border-border px-5 py-2 text-sm font-medium transition hover:bg-secondary">
                Use real time
              </button>
            )}
          </div>
        </section>

        <section className="mt-10 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className={label}>Appearance</h3>
            <button onClick={() => onAppearance(DEFAULT_APPEARANCE)} className="text-xs text-muted-foreground transition hover:text-foreground">
              Reset
            </button>
          </div>
          {colors.map((c) => (
            <label key={c.key} className="flex items-center justify-between gap-4">
              <span className="text-sm">{c.name}</span>
              <input
                type="color"
                aria-label={`${c.name} color`}
                value={appearance[c.key]}
                onChange={(e) => onAppearance({ ...appearance, [c.key]: e.target.value })}
                className="h-9 w-14 cursor-pointer rounded-lg border border-border bg-transparent p-1"
              />
            </label>
          ))}
        </section>

        <section className="mt-10 space-y-3">
          <h3 className={label}>Desktop</h3>
          {launch === null ? (
            <p className="text-sm text-muted-foreground">Launch at startup and background reminders are available in the desktop app.</p>
          ) : (
            <label className="flex items-center justify-between">
              <span className="text-sm">Open at login</span>
              <input
                type="checkbox"
                checked={launch}
                onChange={(e) => void desktop()?.setLaunchAtLogin(e.target.checked).then(setLaunch)}
                className="size-4 accent-[var(--highlight)]"
              />
            </label>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}
