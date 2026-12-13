import { app, BrowserWindow, globalShortcut, ipcMain, shell } from "electron";
import { join } from "node:path";
import { fetchCatalog, fetchAssetToCache, getCachedModel } from "./assets";

let mainWindow: BrowserWindow | null = null;

function toggleLauncher(): void {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow();
    return;
  }

  if (mainWindow.isVisible()) {
    mainWindow.hide();
    return;
  }

  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.show();
  mainWindow.focus();
}

function createWindow(): void {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
    return;
  }

  mainWindow = new BrowserWindow({
    width: 1480,
    height: 940,
    minWidth: 1120,
    minHeight: 720,
    backgroundColor: "#090b10",
    title: "CS2 Skin Studio",
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    show: false
  });

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) void shell.openExternal(url);
    return { action: "deny" };
  });

  if (process.env.ELECTRON_RENDERER_URL) void mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
  else void mainWindow.loadFile(join(__dirname, "../renderer/index.html"));

  mainWindow.on("closed", () => { mainWindow = null; });
}

app.whenReady().then(() => {
  ipcMain.handle("assets:catalog", () => fetchCatalog());
  ipcMain.handle("assets:cache-image", (_event, url: unknown, key: unknown) => {
    if (typeof url !== "string" || typeof key !== "string") throw new Error("Invalid asset request");
    return fetchAssetToCache(url, key, "images", ".png");
  });
  ipcMain.handle("assets:cache-model", (_event, url: unknown, key: unknown) => {
    if (typeof url !== "string" || typeof key !== "string") throw new Error("Invalid model request");
    return fetchAssetToCache(url, key, "models", ".glb");
  });
  ipcMain.handle("assets:model-path", (_event, key: unknown) => {
    if (typeof key !== "string") throw new Error("Invalid model key");
    return getCachedModel(key);
  });

  createWindow();

  const registered = globalShortcut.register("Insert", toggleLauncher);
  if (!registered) console.error("Failed to register global Insert shortcut");

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else toggleLauncher();
  });
});

app.on("will-quit", () => globalShortcut.unregisterAll());
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });