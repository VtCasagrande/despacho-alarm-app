import { app, BrowserWindow, Tray, ipcMain, Notification, dialog, Menu } from 'electron';
import path from 'path';
import fs from 'fs';
import { pathToFileURL } from 'url';
import dotenv from 'dotenv';
import { autoUpdater } from 'electron-updater';

dotenv.config();

import { fetchAlarmData } from './api';
import { createTray, updateTrayTooltip, setTrayIcon } from './tray';
import { checkAndFireNotifications } from './alarms';
import { getSettings, setSettings, setTrayIconPath } from './store';
import type { AlarmItem } from './store';

let detailWindow: BrowserWindow | null = null;
let settingsWindow: BrowserWindow | null = null;
let alertPopupWindow: BrowserWindow | null = null;
let tray: Tray | null = null;
let pollInterval: ReturnType<typeof setInterval> | null = null;
let tooltipInterval: ReturnType<typeof setInterval> | null = null;

let lastData: AlarmItem[] = [];
let lastSync: Date | null = null;
let isOffline = false;
let isQuitting = false;

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function showMainWindow(): void {
  if (detailWindow && !detailWindow.isDestroyed()) {
    detailWindow.show();
    detailWindow.focus();
    return;
  }
  createDetailWindow();
  detailWindow?.show();
}

function createDetailWindow(): void {
  if (detailWindow && !detailWindow.isDestroyed()) {
    detailWindow.show();
    return;
  }
  detailWindow = new BrowserWindow({
    width: 480,
    height: 640,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false,
  });
  detailWindow.loadFile(path.join(__dirname, '../../src/renderer/detail.html'));
  detailWindow.on('closed', () => { detailWindow = null; });
  detailWindow.on('close', (e) => {
    if (!isQuitting) {
      e.preventDefault();
      detailWindow?.hide();
    }
  });
  detailWindow.once('ready-to-show', () => {
    detailWindow?.show();
    sendToDetail('data', { data: lastData, lastSync, isOffline });
  });
  detailWindow.on('show', () => {
    sendToDetail('data', { data: lastData, lastSync, isOffline });
  });
}

type SettingsSection = 'general' | 'ean';

function createSettingsWindow(section?: SettingsSection): void {
  const settingsPath = path.join(__dirname, '../../src/renderer/settings.html');
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    if (section === 'ean') {
      settingsWindow.webContents.send('show-section', 'ean');
    }
    return;
  }
  settingsWindow = new BrowserWindow({
    width: 480,
    height: 560,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false,
  });
  if (section === 'ean') {
    settingsWindow.loadURL(pathToFileURL(settingsPath).href + '#ean');
  } else {
    settingsWindow.loadFile(settingsPath);
  }
  settingsWindow.on('closed', () => { settingsWindow = null; });
  settingsWindow.once('ready-to-show', () => settingsWindow?.show());
}

function sendToDetail(channel: string, payload: unknown): void {
  if (detailWindow && !detailWindow.isDestroyed() && detailWindow.webContents) {
    detailWindow.webContents.send(channel, payload);
  }
}

function showNotification(title: string, body: string): void {
  if (!Notification.isSupported()) return;
  new Notification({ title, body }).show();
}

function showAlertPopup(title: string, body: string): void {
  if (alertPopupWindow && !alertPopupWindow.isDestroyed()) {
    alertPopupWindow.close();
    alertPopupWindow = null;
  }
  alertPopupWindow = new BrowserWindow({
    width: 420,
    height: 240,
    alwaysOnTop: true,
    frame: true,
    title: 'Despacho Alarm',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, '../preload/index.js'),
    },
    show: false,
  });
  alertPopupWindow.loadFile(path.join(__dirname, '../../src/renderer/alert-popup.html'));
  alertPopupWindow.on('closed', () => { alertPopupWindow = null; });
  alertPopupWindow.webContents.once('did-finish-load', () => {
    alertPopupWindow?.webContents.send('alert-content', { title, body });
    alertPopupWindow?.show();
  });
}

async function doPoll(): Promise<void> {
  const result = await fetchAlarmData();
  lastData = result.data;
  lastSync = result.lastSync;
  isOffline = result.status === 'offline';
  const showAlert = (t: string, b: string) => {
    showNotification(t, b);
    showAlertPopup(t, b);
  };
  checkAndFireNotifications(lastData, showAlert);
  updateTrayTooltip(lastData, lastSync, isOffline);
  sendToDetail('data', { data: lastData, lastSync, isOffline });
}

function startPolling(): void {
  const settings = getSettings();
  const ms = Math.max(15, settings.intervalSeconds) * 1000;
  if (pollInterval) clearInterval(pollInterval);
  doPoll();
  pollInterval = setInterval(doPoll, ms);
}

function startTooltipTick(): void {
  if (tooltipInterval) clearInterval(tooltipInterval);
  tooltipInterval = setInterval(() => {
    updateTrayTooltip(lastData, lastSync, isOffline);
  }, 5000);
}

async function onReady(): Promise<void> {
  Menu.setApplicationMenu(null);

  if (app.isPackaged) {
    try {
      const userDataEnv = path.join(app.getPath('userData'), '.env');
      if (fs.existsSync(userDataEnv)) dotenv.config({ path: userDataEnv });
    } catch (_) {}
  }

  const apiUrl = process.env.API_URL || '';
  if (!apiUrl.trim() && app.isPackaged) {
    dialog.showErrorBox(
      'Despacho Alarm – Configuração',
      'Falta configurar a API.\n\n' +
        '1. Pressione Win+R e digite: %APPDATA%\\despacho-alarm\n' +
        '2. Crie um arquivo chamado .env nessa pasta.\n' +
        '3. Adicione duas linhas (Supabase/Lovable):\n\n' +
        'API_URL=https://SEU_PROJECT.supabase.co/functions/v1/get-despachos\n' +
        'API_KEY=sua_publishable_key\n\n' +
        '(API_KEY = chave pública do projeto, no Supabase é a "anon" ou "publishable key").\n' +
        'Depois feche e abra o app de novo.'
    );
  }

  if (process.defaultApp) {
    if (process.argv.length >= 2) {
      app.setAsDefaultProtocolClient('despacho-alarm', process.execPath, [path.resolve(process.argv[1])]);
    }
  } else {
    app.setAsDefaultProtocolClient('despacho-alarm');
  }

  try {
    if (process.platform === 'win32') {
      app.setLoginItemSettings({ openAtLogin: true });
    }
  } catch (_) {}

  tray = createTray(showMainWindow, () => createSettingsWindow(), () => createSettingsWindow('ean'), () => {
    isQuitting = true;
    app.quit();
  });
  updateTrayTooltip([], null, true);

  startPolling();
  startTooltipTick();
  createDetailWindow();
  if (!isDev) detailWindow?.hide();

  if (app.isPackaged) {
    autoUpdater.requestHeaders = { Accept: 'application/atom+xml, application/xml, */*' };
    autoUpdater.autoDownload = true;
    autoUpdater.on('update-available', (info: { version?: string }) => {
      dialog.showMessageBox({
        type: 'info',
        title: 'Atualização disponível',
        message: `Nova versão ${info.version} disponível. O download será iniciado e, ao concluir, reinicie o app para instalar.`,
      }).catch(() => {});
    });
    autoUpdater.on('update-downloaded', () => {
      dialog.showMessageBox({
        type: 'info',
        title: 'Atualização pronta',
        message: 'A atualização foi baixada. Reinicie o aplicativo para instalar.',
        buttons: ['Reiniciar agora', 'Depois'],
      }).then(({ response }) => {
        if (response === 0) autoUpdater.quitAndInstall(false, true);
      }).catch(() => {});
    });
    autoUpdater.on('error', (err: Error) => {
      console.error('Auto-updater error:', err);
    });
    autoUpdater.checkForUpdatesAndNotify().catch(() => {});
  }
}

ipcMain.handle('get-app-version', () => app.getVersion());
ipcMain.handle('check-for-updates', async () => {
  if (!app.isPackaged) return { updateAvailable: false, message: 'Apenas em versão instalada.' };
  try {
    const result = await autoUpdater.checkForUpdates();
    if (result?.updateInfo?.version) {
      return { updateAvailable: true, version: result.updateInfo.version, message: 'Atualização disponível. Reinicie o app quando o download concluir.' };
    }
    return { updateAvailable: false, message: 'Nenhuma atualização disponível.' };
  } catch (e) {
    return { updateAvailable: false, message: (e instanceof Error ? e.message : String(e)) || 'Erro ao verificar.' };
  }
});
ipcMain.handle('choose-tray-icon', async () => {
  const win = (settingsWindow && !settingsWindow.isDestroyed()) ? settingsWindow : (detailWindow && !detailWindow.isDestroyed()) ? detailWindow : null;
  const result = await dialog.showOpenDialog(win as Electron.BrowserWindow, {
    title: 'Escolher ícone do tray',
    filters: [{ name: 'Imagens', extensions: ['png', 'ico', 'jpg', 'jpeg'] }],
    properties: ['openFile'],
  });
  if (result.canceled || !result.filePaths?.length) {
    return { ok: false, error: 'Nenhum arquivo selecionado.' };
  }
  const src = result.filePaths[0];
  const ext = path.extname(src).toLowerCase() || '.png';
  const dest = path.join(app.getPath('userData'), `tray-icon${ext}`);
  try {
    fs.copyFileSync(src, dest);
    setTrayIconPath(dest);
    setTrayIcon(dest);
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg };
  }
});

ipcMain.handle('get-settings', () => getSettings());
ipcMain.handle('set-settings', (_e, settings: { intervalSeconds?: number; notifyAtrasado?: boolean }) => {
  setSettings(settings);
  startPolling();
  return getSettings();
});
ipcMain.handle('refresh-now', async () => {
  await doPoll();
  return { ok: true };
});
ipcMain.handle('test-notification', () => {
  showNotification('Despacho Alarm', 'Notificação de teste.');
});
ipcMain.handle('test-alert-popup', () => {
  showAlertPopup('Despacho Alarm', 'Popup de teste. Este é o alerta que aparece quando um despacho está próximo ou atrasado.');
});
ipcMain.on('alert-close', (e) => {
  const w = BrowserWindow.fromWebContents(e.sender);
  if (w && !w.isDestroyed()) w.close();
});
ipcMain.handle('open-settings', () => {
  createSettingsWindow();
});
ipcMain.handle('open-ean-window', () => {
  createSettingsWindow('ean');
});
ipcMain.handle('submit-ean', async (_e, ean: string) => {
  const trimmed = typeof ean === 'string' ? ean.trim() : '';
  if (!/^\d+$/.test(trimmed)) {
    return { ok: false, error: 'EAN deve conter apenas dígitos.' };
  }
  const apiUrl = process.env.API_URL || '';
  const apiKey = process.env.API_KEY || '';
  const supabaseUrl = apiUrl.replace(/\/functions\/v1\/.*$/, '');
  if (!supabaseUrl || !apiKey) {
    return { ok: false, error: 'API não configurada (API_URL/API_KEY).' };
  }
  try {
    const res = await fetch(`${supabaseUrl}/rest/v1/produtos_faltando_ean`, {
      method: 'POST',
      headers: {
        apikey: apiKey,
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ ean: trimmed, origem: 'tray' }),
    });
    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: text || `Erro ${res.status}` };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, error: msg };
  }
});
ipcMain.handle('quit', () => {
  app.quit();
});

app.whenReady().then(onReady);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    if (detailWindow) return;
    app.quit();
  }
});

const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    showMainWindow();
  });
}
