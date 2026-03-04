import { getSettings } from './store';
import type { AlarmItem } from './store';

const notifiedKeys = new Set<string>();

function alarmKey(item: AlarmItem): string {
  return `${item.nome}:${item.horario_alarme || item.horario_despacho}`;
}

export function checkAndFireNotifications(
  data: AlarmItem[],
  showNotification: (title: string, body: string) => void
): void {
  const settings = getSettings();

  for (const item of data) {
    const key = alarmKey(item);
    const min = item.minutos_restantes;

    if (min <= 0) {
      if (settings.notifyAtrasado && !notifiedKeys.has(key + ':atrasado')) {
        notifiedKeys.add(key + ':atrasado');
        showNotification('Despacho Alarm', `Despacho já passou: ${item.nome}`);
      }
    } else if (min <= 30 && !notifiedKeys.has(key)) {
      notifiedKeys.add(key);
      showNotification('Despacho Alarm', `Em 30 min: ${item.nome}`);
    }
  }
}

export function clearNotifiedKeys(): void {
  notifiedKeys.clear();
}

export function formatTooltipLine(item: AlarmItem): string {
  const name = item.nome;
  const despachoStr = item.horario_despacho
    ? (item.horario_despacho.includes('T')
        ? new Date(item.horario_despacho).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
        : item.horario_despacho)
    : '—';
  if (item.minutos_restantes <= 0) return `${name}: ${despachoStr} (atrasado)`;
  if (item.minutos_restantes <= 30) return `${name}: ${despachoStr} (agora)`;
  return `${name}: ${despachoStr} (faltam ${item.minutos_restantes} min)`;
}

export function buildTooltipText(items: AlarmItem[], lastSync: Date | null, isOffline: boolean): string {
  const lines = items.length ? items.map(formatTooltipLine) : ['Nenhum marketplace'];
  const status = isOffline
    ? `Offline – última sync: ${lastSync ? lastSync.toLocaleString('pt-BR') : 'nunca'}`
    : 'Conectado';
  return lines.join('\n') + '\n\n' + status;
}
