import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { CalEvent } from "@/lib/calendar";

type Props = {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: CalEvent | null;
  defaultDate: string;
  onSave: (e: CalEvent) => void;
  onDelete: (id: string) => void;
};

export function EventDialog({ open, onOpenChange, initial, defaultDate, onSave, onDelete }: Props) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate);
  const [time, setTime] = useState("09:00");

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title ?? "");
    setDate(initial?.date ?? defaultDate);
    setTime(initial?.time ?? "09:00");
  }, [open, initial, defaultDate]);

  const field =
    "w-full rounded-xl border border-border bg-background px-4 py-3 text-[15px] text-foreground outline-hidden transition focus:border-foreground/40";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl border-border bg-card p-8 shadow-soft sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {initial ? "Edit event" : "New event"}
          </DialogTitle>
        </DialogHeader>
        <form
          className="mt-2 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || !date) return;
            onSave({ id: initial?.id ?? crypto.randomUUID(), title: title.trim(), date, time });
          }}
        >
          <label className="block space-y-1.5">
            <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Title</span>
            <input autoFocus className={field} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Coffee with Maya" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Date</span>
              <input type="date" required className={field} value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Time</span>
              <input type="time" required className={field} value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          </div>
          <div className="flex items-center justify-between pt-4">
            {initial ? (
              <button type="button" onClick={() => onDelete(initial.id)} className="text-sm font-medium text-destructive transition hover:opacity-70">
                Delete
              </button>
            ) : <span />}
            <button type="submit" disabled={!title.trim()} className="rounded-full bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-85 active:scale-[0.97] disabled:opacity-30">
              Save
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
