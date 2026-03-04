import { Tray, nativeImage, Menu } from 'electron';
import path from 'path';
import type { AlarmItem } from './store';
import { buildTooltipText } from './alarms';

const TRAY_ICON_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAiklEQVR4AWP4//8/AyWYiSTDQApgJAowMjIyMtALM/7//5+BFMD4n2YGEB0GjP///2eg3ADiDWAk2QAmJiaG////M5BsABMTE8P///8ZSDaAmZmZ4f///wwkG8DCwsLw//9/BpINYGVlZfj//z8DyQawsbEx/P//n4FkAzg4OBj+//9PugEAAAD//2LkLm0AAAAASUVORK5CYII=';

const BELL_ICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13 21a2 2 0 0 1-2 2h0a2 2 0 0 1-2-2v-3h4v3z"/></svg>';

const BELL_ICON_DATA_URL = 'data:image/svg+xml;base64,' + Buffer.from(BELL_ICON_SVG).toString('base64');

let tray: Tray | null = null;

export function createTray(showWindow: () => void, openSettings: () => void, openEanWindow?: () => void): Tray {
  const iconPath = path.join(__dirname, '../../assets/icon.png');
  let icon = nativeImage.createFromPath(iconPath);
  if (icon.isEmpty()) {
    icon = nativeImage.createFromDataURL(BELL_ICON_DATA_URL);
  }
  if (icon.isEmpty()) {
    icon = nativeImage.createFromDataURL(`data:image/png;base64,${TRAY_ICON_BASE64}`);
  }
  tray = new Tray(icon.resize({ width: 16, height: 16 }));

  const menuItems: Electron.MenuItemConstructorOptions[] = [
    { label: 'Abrir', click: showWindow },
    { label: 'Configurações', click: openSettings },
  ];
  if (openEanWindow) {
    menuItems.push({ label: 'Enviar EAN faltando', click: openEanWindow });
  }
  menuItems.push({ type: 'separator' }, { label: 'Sair', role: 'quit' });
  tray.setContextMenu(Menu.buildFromTemplate(menuItems));

  tray.on('click', showWindow);
  return tray;
}

export function updateTrayTooltip(
  items: AlarmItem[],
  lastSync: Date | null,
  isOffline: boolean
): void {
  if (!tray) return;
  tray.setToolTip(buildTooltipText(items, lastSync, isOffline));
}

export function getTray(): Tray | null {
  return tray;
}
