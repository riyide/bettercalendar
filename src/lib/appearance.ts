export type Appearance = { accent: string; background: string; text: string; border: string };
export const APPEARANCE_KEY = "calendar.appearance.v1";
export const DEFAULT_APPEARANCE: Appearance = {
  accent: "#e8776a",
  background: "#fcfaf6",
  text: "#1c1c1c",
  border: "#e6e2dc",
};

export function readAppearance(): Appearance {
  try {
    return { ...DEFAULT_APPEARANCE, ...(JSON.parse(localStorage.getItem(APPEARANCE_KEY) ?? "{}") as Partial<Appearance>) };
  } catch {
    return DEFAULT_APPEARANCE;
  }
}

export function applyAppearance(a: Appearance) {
  const s = document.documentElement.style;
  s.setProperty("--highlight", a.accent);
  s.setProperty("--highlight-soft", `color-mix(in oklab, ${a.accent} 14%, ${a.background})`);
  s.setProperty("--background", a.background);
  s.setProperty("--card", `color-mix(in oklab, ${a.background} 60%, white)`);
  s.setProperty("--popover", `color-mix(in oklab, ${a.background} 60%, white)`);
  s.setProperty("--foreground", a.text);
  s.setProperty("--card-foreground", a.text);
  s.setProperty("--primary", a.text);
  s.setProperty("--primary-foreground", a.background);
  s.setProperty("--secondary", `color-mix(in oklab, ${a.text} 5%, ${a.background})`);
  s.setProperty("--muted-foreground", `color-mix(in oklab, ${a.text} 55%, ${a.background})`);
  s.setProperty("--border", a.border);
  s.setProperty("--input", a.border);
}
