/* Мост между рендерером и Electron (в браузере — заглушки) */

export type Bridge = {
  isElectron: true;
  platform: string;
  versions: () => Promise<any>;
  java: () => Promise<any>;
  launch: (opts: any) => Promise<any>;
  onLaunchEvent: (cb: (e: any) => void) => () => void;
  window: (action: 'minimize' | 'maximize' | 'close') => void;
  openPath: (p: string) => void;
  openExternal: (url: string) => void;
  appInfo: () => Promise<{ version: string; userData: string; totalMemGB: number }>;
  saveConfig: (cfg: any) => Promise<any>;
  loadConfig: () => Promise<any>;
  abort: () => Promise<any>;
};

export const bridge: Bridge | undefined = (window as any).obsidian;

export const isElectron = !!bridge;

/** Portable-сборка (Node SEA + окно Edge): собственного заголовка окна нет */
export const isShell = bridge?.platform === 'shell';

export const fallbackVersions = [
  { id: '1.21.8', type: 'release' },
  { id: '1.21.4', type: 'release' },
  { id: '1.21.1', type: 'release' },
  { id: '1.20.6', type: 'release' },
  { id: '1.20.4', type: 'release' },
  { id: '1.20.1', type: 'release' },
  { id: '1.19.4', type: 'release' },
  { id: '1.18.2', type: 'release' },
  { id: '1.16.5', type: 'release' },
  { id: '1.12.2', type: 'release' },
  { id: '1.8.9', type: 'release' },
];

export async function loadVersions() {
  if (!bridge) return { versions: fallbackVersions, source: 'bundled' as const };
  try {
    const res = await bridge.versions();
    if (res?.versions?.length) return { versions: res.versions, source: 'mojang' as const };
  } catch {
    /* ignore */
  }
  return { versions: fallbackVersions, source: 'bundled' as const };
}

export function offlineUuid(nick: string) {
  // тот же алгоритм, что и у ванильного сервера: UUID v3 от "OfflinePlayer:<ник>"
  let hash = 0;
  for (let i = 0; i < nick.length; i++) hash = (Math.imul(31, hash) + nick.charCodeAt(i)) | 0;
  const hex = (Math.abs(hash).toString(16) + '0'.repeat(8)).slice(0, 8);
  return `${hex}-0000-4000-8000-${hex}${'0'.repeat(4)}`.slice(0, 36);
}
