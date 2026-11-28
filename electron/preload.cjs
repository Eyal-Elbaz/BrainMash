const { contextBridge, ipcRenderer } = require("electron");

const platform = process.platform;

// Lets the stylesheet show the custom title bar before React hydrates.
window.addEventListener("DOMContentLoaded", () => {
  document.documentElement.dataset.shell = "electron";
  document.documentElement.dataset.platform = platform;
});

contextBridge.exposeInMainWorld("brainmash", {
  platform,
  storage: {
    load: () => ipcRenderer.invoke("storage:load"),
    apply: (delta) => ipcRenderer.invoke("storage:apply", delta),
    replace: (state) => ipcRenderer.invoke("storage:replace", state),
    replaceSync: (state) => ipcRenderer.sendSync("storage:replace-sync", state),
    search: (query, workspaceId) =>
      ipcRenderer.invoke("storage:search", query, workspaceId ?? null),
    info: () => ipcRenderer.invoke("storage:info"),
    reveal: () => ipcRenderer.invoke("storage:reveal"),
  },
  theme: {
    set: (theme) => ipcRenderer.send("theme:set", theme),
  },
  attachments: {
    save: (dataUrl) => ipcRenderer.invoke("attachments:save", dataUrl),
  },
  window: {
    minimize: () => ipcRenderer.send("window:minimize"),
    toggleMaximize: () => ipcRenderer.send("window:toggle-maximize"),
    close: () => ipcRenderer.send("window:close"),
    isMaximized: () => ipcRenderer.invoke("window:is-maximized"),
    onMaximizeChange: (callback) => {
      const handler = (_event, value) => callback(Boolean(value));
      ipcRenderer.on("window:maximized", handler);
      return () => ipcRenderer.removeListener("window:maximized", handler);
    },
  },
});
