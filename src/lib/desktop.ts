import type { CalEvent } from "./calendar";

/**
 * Bridge exposed by electron/preload.cjs. Absent in a normal browser,
 * so every call is optional and the web app keeps working on its own.
 */
export type DesktopBridge = {
  notify: (title: string, body: string) => void;
  showAlarm: (event: CalEvent) => void;
  alarmDismissed: () => void;
  syncEvents: (events: CalEvent[]) => void;
  getLaunchAtLogin: () => Promise<boolean>;
  setLaunchAtLogin: (on: boolean) => Promise<boolean>;
};

export function desktop(): DesktopBridge | undefined {
  return (window as unknown as { calendarDesktop?: DesktopBridge }).calendarDesktop;
}
