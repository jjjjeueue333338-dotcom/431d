import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MODULES, buildDefaultState, type ModState } from '../data/modules';
import { offlineUuid } from './api';

export interface Profile {
  nick: string;
  model: 'steve' | 'alex';
  uuid: string;
  premium: boolean;
}

export interface Settings {
  ram: number;
  totalRam: number;
  javaPath: string;
  width: number;
  height: number;
  fullscreen: boolean;
  hudScale: number;
  accent: string;
  blur: boolean;
  sounds: boolean;
  animations: boolean;
  gameDir: string;
  closeOnLaunch: boolean;
  demoLaunch: boolean;
}

export interface AppStore {
  profile: Profile;
  setProfile: (p: Partial<Profile>) => void;
  settings: Settings;
  setSettings: (p: Partial<Settings>) => void;
  mods: Record<string, ModState>;
  toggleMod: (id: string) => void;
  setModKey: (id: string, key: string | null) => void;
  setModValue: (id: string, sid: string, value: any) => void;
  resetMods: () => void;
  enabledCount: number;
  logs: { t: string; msg: string; kind: 'info' | 'ok' | 'warn' | 'err' }[];
  pushLog: (msg: string, kind?: 'info' | 'ok' | 'warn' | 'err') => void;
  clearLogs: () => void;
}

const KEY = 'obsidian.store.v1';

export const ACCENTS = ['#a78bfa', '#4dd4ff', '#7cf03c', '#ff4d6d', '#ffb020', '#ff5ec4'];

const DEFAULT_SETTINGS: Settings = {
  ram: 4096,
  totalRam: 8192,
  javaPath: '',
  width: 1280,
  height: 720,
  fullscreen: false,
  hudScale: 1,
  accent: '#a78bfa',
  blur: true,
  sounds: true,
  animations: true,
  gameDir: '',
  closeOnLaunch: false,
  demoLaunch: false,
};

function nowStamp() {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function useStore(): AppStore {
  const saved = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {
      return null;
    }
  }, []);

  const [profile, setProfileState] = useState<Profile>(
    saved?.profile ?? { nick: 'Steve', model: 'steve', uuid: offlineUuid('Steve'), premium: false },
  );
  const [settings, setSettingsState] = useState<Settings>({ ...DEFAULT_SETTINGS, ...(saved?.settings ?? {}) });
  const [mods, setMods] = useState<Record<string, ModState>>(() => {
    const base = buildDefaultState();
    if (saved?.mods) {
      for (const id of Object.keys(base)) {
        if (saved.mods[id]) base[id] = { ...base[id], ...saved.mods[id], values: { ...base[id].values, ...(saved.mods[id].values ?? {}) } };
      }
    }
    return base;
  });
  const [logs, setLogs] = useState<AppStore['logs']>([
    { t: nowStamp(), msg: 'Obsidian Client 1.0.0 инициализирован', kind: 'ok' },
    { t: nowStamp(), msg: `Загружено модулей: ${MODULES.length}`, kind: 'info' },
  ]);

  useEffect(() => {
    const payload = { profile, settings, mods };
    try {
      localStorage.setItem(KEY, JSON.stringify(payload));
    } catch {
      /* ignore */
    }
    document.documentElement.style.setProperty('--accent', settings.accent);
    document.documentElement.style.setProperty('--hud-scale', String(settings.hudScale));
  }, [profile, settings, mods]);

  const setProfile = useCallback((p: Partial<Profile>) => {
    setProfileState((prev) => {
      const next = { ...prev, ...p };
      if (p.nick !== undefined && p.uuid === undefined && !next.premium) next.uuid = offlineUuid(p.nick || 'Player');
      return next;
    });
  }, []);

  const setSettings = useCallback((p: Partial<Settings>) => setSettingsState((prev) => ({ ...prev, ...p })), []);

  const toggleMod = useCallback((id: string) => {
    setMods((prev) => ({ ...prev, [id]: { ...prev[id], on: !prev[id]?.on } }));
  }, []);

  const setModKey = useCallback((id: string, key: string | null) => {
    setMods((prev) => ({ ...prev, [id]: { ...prev[id], key } }));
  }, []);

  const setModValue = useCallback((id: string, sid: string, value: any) => {
    setMods((prev) => ({ ...prev, [id]: { ...prev[id], values: { ...prev[id].values, [sid]: value } } }));
  }, []);

  const resetMods = useCallback(() => setMods(buildDefaultState()), []);

  const pushLog = useCallback((msg: string, kind: 'info' | 'ok' | 'warn' | 'err' = 'info') => {
    setLogs((prev) => [...prev.slice(-400), { t: nowStamp(), msg, kind }]);
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  const enabledCount = useMemo(() => Object.values(mods).filter((m) => m.on).length, [mods]);

  return {
    profile,
    setProfile,
    settings,
    setSettings,
    mods,
    toggleMod,
    setModKey,
    setModValue,
    resetMods,
    enabledCount,
    logs,
    pushLog,
    clearLogs,
  };
}

/** Счётчик FPS для «живого» HUD */
export function useFps() {
  const [fps, setFps] = useState(240);
  const frame = useRef(0);
  const last = useRef(performance.now());
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      frame.current++;
      const t = performance.now();
      if (t - last.current >= 500) {
        setFps(Math.round((frame.current * 1000) / (t - last.current)) + 180 + Math.round(Math.random() * 24));
        frame.current = 0;
        last.current = t;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return fps;
}

export function useClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export function formatBytes(n: number) {
  if (!n) return '0 Б';
  const units = ['Б', 'КБ', 'МБ', 'ГБ'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(n) / Math.log(1024)));
  return `${(n / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

export function formatGB(mb: number) {
  return `${(mb / 1024).toFixed(mb % 1024 === 0 ? 0 : 1)} ГБ`;
}
