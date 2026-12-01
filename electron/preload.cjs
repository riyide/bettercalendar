// Exposes window.calendarDesktop (typed in src/lib/desktop.ts) to the web app.
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("calendarDesktop", {
  notify: (title, body) => ipcRenderer.send("notify", { title, body }),
  showAlarm: (event) => ipcRenderer.send("alarm:show", event),
  alarmDismissed: () => ipcRenderer.send("alarm:dismissed"),
  syncEvents: (events) => ipcRenderer.send("events:sync", events),
  getLaunchAtLogin: () => ipcRenderer.invoke("login:get"),
  setLaunchAtLogin: (on) => ipcRenderer.invoke("login:set", on),
});
