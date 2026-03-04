import Store from 'electron-store';

type StoreShape = {
  cache?: { data: AlarmItem[]; at: number };
  settings?: { intervalSeconds: number; notifyAtrasado: boolean };
  trayIconPath?: string;
};

const store = new Store<StoreShape>({ name: 'despacho-alarm' }) as Store<StoreShape> & {
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  delete(key: string): void;
};

export interface AlarmItem {
  nome: string;
  horario_despacho: string;
  horario_alarme: string;
  minutos_restantes: number;
}

const CACHE_KEY = 'cache';
const SETTINGS_KEY = 'settings';
const CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24h

export function getCache(): { data: AlarmItem[]; at: number } | null {
  const c = store.get(CACHE_KEY) as { data: AlarmItem[]; at: number } | undefined;
  if (!c?.data?.length || !c.at) return null;
  if (Date.now() - c.at > CACHE_MAX_AGE_MS) return null;
  return c;
}

export function setCache(data: AlarmItem[], at: number): void {
  store.set(CACHE_KEY, { data, at });
}

export interface AppSettings {
  intervalSeconds: number;
  notifyAtrasado: boolean;
}

const DEFAULT_SETTINGS: AppSettings = { intervalSeconds: 60, notifyAtrasado: false };

export function getSettings(): AppSettings {
  const s = store.get(SETTINGS_KEY) as Partial<AppSettings> | undefined;
  return { ...DEFAULT_SETTINGS, ...s };
}

export function setSettings(settings: Partial<AppSettings>): void {
  const current = getSettings();
  store.set(SETTINGS_KEY, { ...current, ...settings });
}

const TRAY_ICON_PATH_KEY = 'trayIconPath';

export function getTrayIconPath(): string | undefined {
  return store.get(TRAY_ICON_PATH_KEY) as string | undefined;
}

export function setTrayIconPath(path: string): void {
  store.set(TRAY_ICON_PATH_KEY, path);
}
