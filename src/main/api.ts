import { getCache, setCache, type AlarmItem } from './store';

function getDespachosUrl(): string {
  const base = (process.env.API_URL || '').trim().replace(/\/$/, '');
  if (!base) return '';
  if (base.includes('/functions/v1/')) return base;
  return `${base}/despachos`;
}

function getApiKey(): string {
  return (process.env.API_KEY || '').trim();
}

export type ConnectionStatus = 'connected' | 'offline';

export interface FetchResult {
  status: ConnectionStatus;
  data: AlarmItem[];
  lastSync: Date | null;
  error?: string;
}

export async function fetchAlarmData(): Promise<FetchResult> {
  const url = getDespachosUrl();
  if (!url) {
    const cache = getCache();
    return {
      status: 'offline',
      data: cache?.data ?? [],
      lastSync: cache?.at ? new Date(cache.at) : null,
      error: 'API_URL não configurada',
    };
  }

  try {
    const headers: Record<string, string> = {};
    const key = getApiKey();
    if (key) headers['Authorization'] = `Bearer ${key}`;
    const res = await fetch(url, { method: 'GET', headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const raw = (await res.json()) as unknown;
    const list = Array.isArray(raw) ? raw : [];
    const data = list.map((item: Record<string, unknown>) => ({
      nome: String(item.nome ?? ''),
      horario_despacho: String(item.horario_despacho ?? ''),
      horario_alarme: String(item.horario_alarme ?? ''),
      minutos_restantes: Number(item.minutos_restantes ?? 0),
    })) as AlarmItem[];
    const at = Date.now();
    setCache(data, at);
    return { status: 'connected', data, lastSync: new Date(at) };
  } catch (err) {
    const cache = getCache();
    return {
      status: 'offline',
      data: cache?.data ?? [],
      lastSync: cache?.at ? new Date(cache.at) : null,
      error: err instanceof Error ? err.message : 'Erro de rede',
    };
  }
}
