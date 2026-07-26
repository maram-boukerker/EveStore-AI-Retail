const path = require("path");
const { app, BrowserWindow, shell } = require("electron");
const { createOpsStaticServer } = require("./server");

const OPS_DEV_URL = process.env.ELECTRON_START_URL || "http://localhost:4310";
const OPS_DEV_ORIGIN = (() => {
  try {
    return new URL(OPS_DEV_URL).origin;
  } catch {
    return "http://localhost:4310";
  }
})();
const OPS_PACKAGED_PORT = Number(process.env.ELECTRON_PACKAGED_PORT || 5123);
const OPS_PACKAGED_ORIGIN = `http://localhost:${OPS_PACKAGED_PORT}`;
let staticServerHandle = null;

const isSafeNavigation = (targetUrl) => {
  try {
    const origin = new URL(targetUrl).origin;
    return origin === OPS_DEV_ORIGIN || origin === OPS_PACKAGED_ORIGIN;
  } catch {
    return false;
  }
};

const createMainWindow = async () => {
  let startUrl = OPS_DEV_URL;
  if (app.isPackaged) {
    const buildDirectory = path.join(process.resourcesPath, "build-ops");
    staticServerHandle = await createOpsStaticServer({
      buildDirectory,
      port: OPS_PACKAGED_PORT,
    });
    startUrl = staticServerHandle.origin;
  }

  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      sandbox: true,
    },
  });

  win.once("ready-to-show", () => {
    win.show();
  });

  // Block unexpected in-app navigation away from the known ops runtime.
  win.webContents.on("will-navigate", (event, navigationUrl) => {
    if (!isSafeNavigation(navigationUrl)) {
      event.preventDefault();
      shell.openExternal(navigationUrl).catch(() => {});
    }
  });

  // Block new windows/popups in Electron; open externally instead.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url).catch(() => {});
    return { action: "deny" };
  });

  win.loadURL(startUrl);
};

const closeStaticServer = async () => {
  if (staticServerHandle) {
    await staticServerHandle.close();
    staticServerHandle = null;
  }
};

app.whenReady().then(async () => {
  await createMainWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createMainWindow().catch((error) => {
        console.error("Failed to re-create window:", error);
      });
    }
  });
});

app.on("before-quit", async () => {
  await closeStaticServer();
});

app.on("window-all-closed", async () => {
  await closeStaticServer();
  if (process.platform !== "darwin") {
    app.quit();
  }
});
