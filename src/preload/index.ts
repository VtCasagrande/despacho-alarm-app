import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('api', {
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  refreshNow: () => ipcRenderer.invoke('refresh-now'),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSettings: (s: { intervalSeconds?: number; notifyAtrasado?: boolean }) => ipcRenderer.invoke('set-settings', s),
  testNotification: () => ipcRenderer.invoke('test-notification'),
  testAlertPopup: () => ipcRenderer.invoke('test-alert-popup'),
  onData: (cb: (payload: { data: unknown[]; lastSync: Date | null; isOffline: boolean }) => void) => {
    ipcRenderer.on('data', (_e, payload) => cb(payload));
  },
  onAlertContent: (cb: (data: { title: string; body: string }) => void) => {
    ipcRenderer.on('alert-content', (_e, data) => cb(data));
  },
  closeAlert: () => ipcRenderer.send('alert-close'),
  openSettings: () => ipcRenderer.invoke('open-settings'),
  openEanWindow: () => ipcRenderer.invoke('open-ean-window'),
  onShowSection: (cb: (section: string) => void) => {
    ipcRenderer.on('show-section', (_e, section: string) => cb(section));
  },
  submitEan: (ean: string) => ipcRenderer.invoke('submit-ean', ean),
  quit: () => ipcRenderer.invoke('quit'),
  chooseTrayIcon: () => ipcRenderer.invoke('choose-tray-icon') as Promise<{ ok: boolean; error?: string }>,
});
