const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  nativeTheme,
  net,
  protocol,
  shell,
} = require("electron");
const { createServer } = require("node:net");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { createStore } = require("./db.cjs");
const { createAttachments, ATTACHMENT_SCHEME } = require("./attachments.cjs");

const PREFERRED_PORT = 47891;
const isMac = process.platform === "darwin";

// Note images are served from a custom scheme; this must run before app ready.
protocol.registerSchemesAsPrivileged([
  {
    scheme: ATTACHMENT_SCHEME,
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: true,
    },
  },
]);

let mainWindow = null;
let serverProcess = null;
let appOrigin = "";

/* ------------------------------------------------------------------ */
/* Local server                                                        */
/* ------------------------------------------------------------------ */

function tryListen(port) {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close(() => reject(new Error("Unable to reserve a local server port.")));
        return;
      }
      server.close((error) => (error ? reject(error) : resolve(address.port)));
    });
  });
}

// A stable port keeps the app's origin the same between launches.
async function reservePort() {
  try {
    return await tryListen(PREFERRED_PORT);
  } catch {
    return tryListen(0);
  }
}

async function waitForServer(url) {
  const deadline = Date.now() + 20_000;
  let lastError;

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
      lastError = new Error(`The local server returned ${response.status}.`);
    } catch (error) {
      lastError = error;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  throw lastError ?? new Error("The local server did not start in time.");
}

async function startServer() {
  const port = await reservePort();
  const outputPath = path.join(process.resourcesPath, ".output");
  const entryPath = path.join(outputPath, "server", "index.mjs");

  serverProcess = spawn(process.execPath, [entryPath], {
    cwd: outputPath,
    env: {
      ...process.env,
      ELECTRON_RUN_AS_NODE: "1",
      NITRO_HOST: "127.0.0.1",
      NITRO_PORT: String(port),
    },
    stdio: "pipe",
    windowsHide: true,
  });

  serverProcess.stderr.on("data", (data) => console.error(`BrainMash server: ${data}`));
  serverProcess.on("error", (error) => console.error("Unable to start BrainMash server:", error));

  const url = `http://127.0.0.1:${port}`;
  await waitForServer(url);
  return url;
}

/* ------------------------------------------------------------------ */
/* Persistent storage                                                  */
/* Notes live in SQLite with a full-text index (see db.cjs); a JSON     */
/* copy is kept for portability and daily snapshots. Fully independent  */
/* of the local server port or any browser storage.                    */
/* ------------------------------------------------------------------ */

let store = null;
let attachments = null;

ipcMain.handle("storage:load", () => store.load());
ipcMain.handle("storage:apply", (_event, delta) => store.apply(delta));
ipcMain.handle("storage:replace", (_event, state) => store.replace(state));
ipcMain.on("storage:replace-sync", (event, state) => {
  event.returnValue = store.replace(state);
});
ipcMain.handle("storage:search", (_event, query, workspaceId) =>
  store.search(query, workspaceId ?? null),
);
ipcMain.handle("storage:info", () => store.info());
ipcMain.handle("storage:reveal", () => {
  shell.showItemInFolder(store.revealPath());
});

// Images live in their own folder; the renderer only ever sends image data URLs.
ipcMain.handle("attachments:save", (_event, dataUrl) => attachments?.save(dataUrl) ?? null);

/** Serves `brainmash-attachment://<name>` from the attachments folder. */
function registerAttachmentProtocol() {
  protocol.handle(ATTACHMENT_SCHEME, (request) => {
    const url = new URL(request.url);
    // For a standard scheme the name lands in the host part; accept a path too.
    const name = decodeURIComponent(url.hostname || url.pathname).replace(/^\/+/, "");
    const file = attachments?.resolve(name);
    if (!file) return new Response("Not found", { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
}

/* ------------------------------------------------------------------ */
/* Window                                                              */
/* ------------------------------------------------------------------ */

function senderWindow(event) {
  return BrowserWindow.fromWebContents(event.sender);
}

// Keeps native surfaces (scrollbars, window background) in step with the chosen theme.
ipcMain.on("theme:set", (event, theme) => {
  if (!["system", "light", "dark"].includes(theme)) return;
  nativeTheme.themeSource = theme;
  senderWindow(event)?.setBackgroundColor(nativeTheme.shouldUseDarkColors ? "#161412" : "#fbfaf5");
});

ipcMain.on("window:minimize", (event) => senderWindow(event)?.minimize());
ipcMain.on("window:toggle-maximize", (event) => {
  const win = senderWindow(event);
  if (!win) return;
  if (win.isMaximized()) win.unmaximize();
  else win.maximize();
});
ipcMain.on("window:close", (event) => senderWindow(event)?.close());
ipcMain.handle("window:is-maximized", (event) => senderWindow(event)?.isMaximized() ?? false);

function installShortcuts(win) {
  win.webContents.on("before-input-event", (event, input) => {
    if (input.type !== "keyDown") return;
    const mod = input.control || input.meta;
    const contents = win.webContents;

    if (input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      event.preventDefault();
    } else if (mod && (input.key === "=" || input.key === "+")) {
      contents.setZoomLevel(Math.min(contents.getZoomLevel() + 0.5, 3));
      event.preventDefault();
    } else if (mod && input.key === "-") {
      contents.setZoomLevel(Math.max(contents.getZoomLevel() - 0.5, -3));
      event.preventDefault();
    } else if (mod && input.key === "0") {
      contents.setZoomLevel(0);
      event.preventDefault();
    } else if (mod && input.shift && input.key.toLowerCase() === "i") {
      contents.toggleDevTools();
      event.preventDefault();
    }
  });
}

function createWindow(url) {
  appOrigin = new URL(url).origin;

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: nativeTheme.shouldUseDarkColors ? "#161412" : "#fbfaf5",
    title: "BrainMash",
    icon: path.join(__dirname, "assets", "icon.png"),
    show: false,
    // The window draws its own title bar and border (see Titlebar.tsx).
    frame: isMac,
    titleBarStyle: isMac ? "hiddenInset" : undefined,
    trafficLightPosition: isMac ? { x: 16, y: 13 } : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow.show());

  const notifyMaximized = () => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send(
      "window:maximized",
      mainWindow.isMaximized() || mainWindow.isFullScreen(),
    );
  };
  mainWindow.on("maximize", notifyMaximized);
  mainWindow.on("unmaximize", notifyMaximized);
  mainWindow.on("enter-full-screen", notifyMaximized);
  mainWindow.on("leave-full-screen", notifyMaximized);

  // External links open in the system browser, never inside the app.
  mainWindow.webContents.setWindowOpenHandler(({ url: target }) => {
    if (/^https?:\/\//i.test(target)) shell.openExternal(target);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, target) => {
    if (new URL(target).origin !== appOrigin) {
      event.preventDefault();
      if (/^https?:\/\//i.test(target)) shell.openExternal(target);
    }
  });

  installShortcuts(mainWindow);
  mainWindow.loadURL(url);
}

function buildMenu() {
  if (isMac) {
    // macOS needs an Edit menu for copy/paste shortcuts; it is not shown in the window.
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }]),
    );
  } else {
    Menu.setApplicationMenu(null);
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  });

  app.whenReady().then(async () => {
    buildMenu();
    const userData = app.getPath("userData");
    store = createStore(userData);
    attachments = createAttachments(userData);
    registerAttachmentProtocol();
    try {
      createWindow(await startServer());
    } catch (error) {
      console.error(error);
      dialog.showErrorBox(
        "BrainMash could not start",
        error instanceof Error ? error.message : "An unexpected startup error occurred.",
      );
      app.quit();
    }
  });
}

app.on("window-all-closed", () => app.quit());
app.on("before-quit", () => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
  store?.close();
});
