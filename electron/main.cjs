// Desktop shell: serves the built app on 127.0.0.1, keeps running in the tray,
// shows native notifications and raises the full-screen alarm above other apps.
const { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, net, Notification, shell, Tray } = require("electron");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { Readable, pipeline } = require("node:stream");
const { pathToFileURL } = require("node:url");

const PORT = 20000 + ([...app.getName()].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) >>> 0, 0) % 12000);
const HOST = `127.0.0.1:${PORT}`;
const DIST = path.join(__dirname, "dist");
const SERVER = ["index.mjs", "index.js"].map((f) => path.join(DIST, "server", f)).find((f) => fs.existsSync(f));
const CLIENT = SERVER ? path.join(DIST, "client") : DIST;

async function fileResponse(file, range) {
  const { size } = fs.statSync(file);
  const [, from, to] = /^bytes=(\d*)-(\d*)$/.exec(range ?? "") ?? [];
  const start = from ? Number(from) : Math.max(size - Number(to || size), 0);
  const end = from && to ? Math.min(Number(to), size - 1) : size - 1;
  const partial = Boolean(from || to) && start <= end;
  const response = await net.fetch(pathToFileURL(file).href, partial ? { headers: { range: `bytes=${start}-${end}` } } : undefined);
  const type = response.headers.get("content-type") ?? "application/octet-stream";
  const headers = { "content-type": type, "accept-ranges": "bytes", "content-length": String(partial ? end - start + 1 : size) };
  if (partial) headers["content-range"] = `bytes ${start}-${end}/${size}`;
  return new Response(response.body, { status: partial ? 206 : 200, headers });
}

let appServer;
async function respond(req) {
  const url = new URL(req.url, `http://${HOST}`);
  const file = path.join(CLIENT, decodeURIComponent(url.pathname));
  if (file.startsWith(CLIENT + path.sep) && fs.existsSync(file) && fs.statSync(file).isFile()) {
    return fileResponse(file, req.headers.range);
  }
  if (!SERVER) return fileResponse(path.join(CLIENT, "index.html"));
  appServer ??= (await import(pathToFileURL(SERVER).href)).default;
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) headers.set(name, String(value));
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(url, { method: req.method, headers, body });
  const response = await appServer.fetch(request, {}, { waitUntil() {}, passThroughOnException() {} });
  const responseHeaders = new Headers(response.headers);
  for (const name of ["content-encoding", "content-length", "transfer-encoding"]) responseHeaders.delete(name);
  return new Response(response.body, { status: response.status, headers: responseHeaders });
}

const server = http.createServer(async (req, res) => {
  const site = req.headers["sec-fetch-site"];
  const navigation = req.method === "GET" && req.headers["sec-fetch-mode"] === "navigate" && req.headers["sec-fetch-dest"] === "document";
  if (req.headers.host !== HOST || (site && site !== "same-origin" && site !== "none" && !navigation)) return res.writeHead(403).end();
  try {
    const response = await respond(req);
    const headers = Object.fromEntries(response.headers);
    const cookies = response.headers.getSetCookie();
    if (cookies.length) headers["set-cookie"] = cookies;
    res.writeHead(response.status, headers);
    if (response.body) pipeline(Readable.fromWeb(response.body), res, () => {});
    else res.end();
  } catch (error) {
    console.error(error);
    res.writeHead(500).end(String(error));
  }
});

let win;
let tray;
let quitting = false;

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    show: !process.argv.includes("--hidden"),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
      // Keep the reminder timer running at full speed while minimized or hidden.
      backgroundThrottling: false,
    },
  });
  win.loadURL(`http://${HOST}/`);
  // Closing the window hides it to the tray instead of quitting.
  win.on("close", (e) => {
    if (quitting) return;
    e.preventDefault();
    win.hide();
  });
}

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createTray() {
  const iconFile = path.join(CLIENT, "favicon.ico");
  const icon = fs.existsSync(iconFile) ? nativeImage.createFromPath(iconFile).resize({ width: 16, height: 16 }) : nativeImage.createEmpty();
  tray = new Tray(icon);
  tray.setToolTip(app.getName());
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Open Calendar", click: showWindow },
      { type: "separator" },
      { label: "Quit", click: () => { quitting = true; app.quit(); } },
    ]),
  );
  tray.on("click", showWindow);
}

ipcMain.on("notify", (_e, { title, body }) => {
  if (!Notification.isSupported()) return;
  const n = new Notification({ title, body, urgency: "critical" });
  n.on("click", showWindow);
  n.show();
});

// Full-screen alarm: raise the window above every other app; the page draws the alarm.
ipcMain.on("alarm:show", () => {
  if (!win) return;
  showWindow();
  win.setAlwaysOnTop(true, "screen-saver");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  if (process.platform === "darwin") win.setSimpleFullScreen(true);
  else win.setFullScreen(true);
  app.focus({ steal: true });
});
ipcMain.on("alarm:dismissed", () => {
  if (!win) return;
  win.setAlwaysOnTop(false);
  win.setVisibleOnAllWorkspaces(false);
  if (process.platform === "darwin") win.setSimpleFullScreen(false);
  else win.setFullScreen(false);
});

// Events are mirrored here so a future main-process scheduler can read them.
let events = [];
ipcMain.on("events:sync", (_e, list) => { events = Array.isArray(list) ? list : []; });

ipcMain.handle("login:get", () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle("login:set", (_e, on) => {
  app.setLoginItemSettings({ openAtLogin: Boolean(on), openAsHidden: true, args: ["--hidden"] });
  return app.getLoginItemSettings().openAtLogin;
});

app.on("web-contents-created", (_event, contents) => {
  contents.setWindowOpenHandler(({ url }) => {
    const own = `${URL.parse(contents.getURL())?.origin}/`;
    if (url === "about:blank" || url.startsWith(own) || url.startsWith(`blob:${own}`)) return { action: "allow" };
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
});

if (!app.requestSingleInstanceLock()) app.exit(0);
app.on("second-instance", showWindow);
app.on("activate", showWindow);
app.on("before-quit", () => { quitting = true; });
// Keep running in the background when the window is closed.
app.on("window-all-closed", () => {});
if (process.platform === "win32") app.setAppUserModelId("app.calendar.desktop");
app.whenReady().then(() => {
  server.once("error", (error) => {
    dialog.showErrorBox(app.getName(), `Could not start: port ${PORT} is in use (${error.code}).`);
    app.quit();
  });
  server.listen(PORT, "127.0.0.1", () => { createWindow(); createTray(); });
});
