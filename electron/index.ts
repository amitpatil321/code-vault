import { app, BrowserWindow } from "electron";
import path from "path";
import { fileURLToPath } from "url";

const createWindow = () => {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);

  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    resizable: true,
    title: "CodeVault",
  });

  win.setMinimumSize(1200, 800);
  win.maximize();

  if (process.env.NODE_ENV?.trim() === "development") {
    win.loadURL("http://localhost:5000");
  } else {
    win.loadFile(path.join(__dirname, "../app/dist/public/index.html"));
  }
};

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
