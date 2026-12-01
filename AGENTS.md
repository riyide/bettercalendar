<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Calendar events are stored in browser localStorage (key calendar.events.v1) for now; why: no accounts yet, move to Lovable Cloud when sign-in is added.
- Month grid logic lives in src/lib/calendar.ts with tests in src/test/calendar.test.ts; why: keeps date math testable outside the UI.
- Event alarms: full-screen overlay fires for events due within the last hour while the app is open; dismissed ids in localStorage calendar.dismissed.v1, cleared when an event is edited; why: alarm must be clicked off and not re-ring after reload.
- Desktop: electron/ (main.cjs, preload.cjs) wraps the bundled build; web code talks to it only via the optional window.calendarDesktop bridge (src/lib/desktop.ts); why: the same app must keep working in a plain browser.
- Reminders run in the renderer (src/lib/reminders.ts); Electron keeps them alive when minimized/hidden via backgroundThrottling:false and close-to-tray; why: one scheduler for web and desktop.
- App "now" = real time + user offset (src/lib/clock.ts, calendar.clockOffset.v1); appearance colors override CSS tokens at runtime (src/lib/appearance.ts); why: Settings can change date/time and colors without touching styles.css.
