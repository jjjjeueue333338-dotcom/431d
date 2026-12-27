import { useCallback, useEffect, useRef, useState } from 'react';
import { Sidebar, type View } from './components/Sidebar';
import { TitleBar } from './components/TitleBar';
import { PlayView, type JavaInfo } from './components/PlayView';
import { ClientView } from './components/ClientView';
import { SettingsView } from './components/SettingsView';
import { LogsView } from './components/LogsView';
import { LaunchOverlay, type Stage } from './components/LaunchOverlay';
import { GameView } from './components/game/GameView';
import { bridge, isElectron, loadVersions, fallbackVersions } from './lib/api';
import { useFps, useStore } from './lib/store';

const APP_VERSION = '1.1.0';

interface StageDef {
  key: string;
  label: string;
  detail: string;
  logs: string[];
}

const STAGE_DEFS: StageDef[] = [
  {
    key: 'env',
    label: 'Проверка окружения',
    detail: 'Java · память',
    logs: ['Obsidian Launcher 1.0.0 · startup', 'Платформа: win32 x64 · Node 22', 'Проверка JVM…'],
  },
  {
    key: 'manifest',
    label: 'Манифест версии',
    detail: 'launchermeta.mojang.com',
    logs: ['GET version_manifest_v2.json', 'Выбрана версия · release', 'Скачивание client.jar'],
  },
  {
    key: 'libraries',
    label: 'Библиотеки',
    detail: 'classpath',
    logs: ['Проверка библиотек…', 'LWJGL 3 · Gson · Netty · OK', 'Hash-проверка пройдена'],
  },
  {
    key: 'assets',
    label: 'Ассеты',
    detail: 'звуки · языки · модели',
    logs: ['Индекс ассетов получен', 'Загрузка объектов…', 'Ассеты готовы'],
  },
  {
    key: 'args',
    label: 'Аргументы JVM',
    detail: '-Xmx · G1GC',
    logs: ['Сборка classpath', 'Флаги JVM применены', 'Поиск main-класса…'],
  },
  {
    key: 'spawn',
    label: 'Запуск Minecraft',
    detail: 'OpenGL',
    logs: ['Старт процесса JVM', 'Инициализация OpenGL 4.6', 'Загрузка мира… 100%', 'Клиент подключён к игре'],
  },
];

const THRESHOLDS = [0, 14, 34, 58, 78, 92];

const emptyStages = (): Stage[] => STAGE_DEFS.map((s) => ({ key: s.key, label: s.label, status: 'pending', detail: s.detail }));

export default function App() {
  const store = useStore();
  const fps = useFps();

  const [view, setView] = useState<View>('play');
  const [versions, setVersions] = useState<{ id: string; type?: string }[]>(fallbackVersions);
  const [version, setVersion] = useState('1.21.4');
  const [javaInfo, setJavaInfo] = useState<JavaInfo | null>(null);
  const [javaChecking, setJavaChecking] = useState(false);
  const [lastLaunch, setLastLaunch] = useState<{ at: string; duration: number } | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const [ping] = useState(12 + Math.round(Math.random() * 6));

  const [launchOpen, setLaunchOpen] = useState(false);
  const [percent, setPercent] = useState(0);
  const [stages, setStages] = useState<Stage[]>(emptyStages());
  const [launchLogs, setLaunchLogs] = useState<string[]>([]);
  const [launchDone, setLaunchDone] = useState(false);
  const [launchError, setLaunchError] = useState<string | null>(null);
  const [realLaunch, setRealLaunch] = useState(false);
  const timer = useRef<number | null>(null);
  const toastSeq = useRef(1);

  const toast = useCallback((text: string) => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev.slice(-3), { id, text }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3200);
  }, []);

  const stopTimer = () => {
    if (timer.current) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
  };

  /* ── Стартовая инициализация ─────────────────────────────────────────── */
  useEffect(() => {
    loadVersions().then(({ versions: list, source }) => {
      setVersions(list);
      if (list.length) {
        const preferred = list.find((v) => v.id === '1.21.4') ?? list.find((v) => v.id === '1.21.8') ?? list[0];
        setVersion((cur) => (list.some((v) => v.id === cur) ? cur : preferred.id));
      }
      store.pushLog(source === 'mojang' ? `Манифест Mojang: доступно ${list.length} версий` : 'Манифест недоступен — используется встроенный список версий', source === 'mojang' ? 'ok' : 'warn');
    });

    if (bridge) {
      bridge
        .appInfo()
        .then((info) => {
          store.setSettings({ totalRam: Math.round(info.totalMemGB * 1024) });
          store.pushLog(`Каталог клиента: ${info.userData}`, 'info');
        })
        .catch(() => undefined);
      bridge
        .java()
        .then((info) => {
          setJavaInfo(info);
          store.pushLog(info.found ? `Java ${info.version} найдена: ${info.path}` : `Java не найдена: ${info.error ?? 'не установлена'}`, info.found ? 'ok' : 'warn');
        })
        .catch(() => undefined);
    } else {
      store.pushLog('Веб-превью: реальный запуск игры доступен только в .exe', 'warn');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Проверка Java ───────────────────────────────────────────────────── */
  const checkJava = useCallback(async () => {
    if (!bridge) {
      toast('Проверка Java работает в установленном приложении');
      return;
    }
    setJavaChecking(true);
    try {
      const info = await bridge.java();
      setJavaInfo(info);
      toast(info.found ? `Java ${info.version} найдена` : 'Java не найдена — установите JDK 21');
      store.pushLog(info.found ? `Java ${info.version}: ${info.path}` : 'Java не найдена', info.found ? 'ok' : 'err');
    } finally {
      setJavaChecking(false);
    }
  }, [store, toast]);

  /* ── Запуск ──────────────────────────────────────────────────────────── */
  const startLaunch = useCallback(() => {
    const real = isElectron && !store.settings.demoLaunch;
    setRealLaunch(real);
    setLaunchOpen(true);
    setPercent(0);
    setStages(emptyStages());
    setLaunchLogs([`Подготовка запуска ${version}…`]);
    setLaunchDone(false);
    setLaunchError(null);
    store.pushLog(`Запуск ${version} · ${real ? 'режим' : 'демо-режим'}`, 'info');

    if (real && bridge) {
      const unsub = bridge.onLaunchEvent((ev: any) => {
        if (ev.type === 'log') {
          setLaunchLogs((prev) => [...prev.slice(-40), ev.msg]);
          store.pushLog(ev.msg, ev.kind ?? 'info');
        } else if (ev.type === 'step') {
          setStages((prev) =>
            prev.map((s) => {
              const idx = STAGE_DEFS.findIndex((d) => d.key === ev.key);
              const cur = STAGE_DEFS.findIndex((d) => d.key === s.key);
              if (idx < 0) return s;
              return { ...s, status: cur < idx ? 'done' : cur === idx ? 'active' : 'pending' };
            }),
          );
        } else if (ev.type === 'progress') {
          setPercent(ev.percent);
        } else if (ev.type === 'done') {
          setPercent(100);
          setStages((prev) => prev.map((s) => ({ ...s, status: 'done' })));
          setLaunchDone(true);
          setLastLaunch({ at: new Date().toLocaleTimeString('ru-RU').slice(0, 5), duration: ev.duration ?? 4000 });
          unsub();
        } else if (ev.type === 'error') {
          setLaunchError(ev.message);
          store.pushLog(`Ошибка запуска: ${ev.message}`, 'err');
          unsub();
        }
      });
      bridge.launch({ version, profile: store.profile, settings: store.settings }).catch((err: any) => {
        setLaunchError(String(err?.message ?? err));
        store.pushLog(`Ошибка запуска: ${err}`, 'err');
      });
      return;
    }

    /* Демо-сборка */
    const startedAt = Date.now();
    const emitted = new Set<number>();
    let p = 0;
    stopTimer();
    timer.current = window.setInterval(() => {
      p = Math.min(100, p + 1.4 + Math.random() * 2.6);
      setPercent(p);
      let activeIdx = 0;
      THRESHOLDS.forEach((t, i) => {
        if (p >= t) activeIdx = i;
      });
      setStages((prev) => prev.map((s, i) => ({ ...s, status: i < activeIdx ? 'done' : i === activeIdx ? 'active' : 'pending' })));
      for (let i = 0; i <= activeIdx; i++) {
        if (!emitted.has(i)) {
          emitted.add(i);
          STAGE_DEFS[i].logs.forEach((line, j) => {
            setTimeout(() => {
              setLaunchLogs((prev) => [...prev.slice(-40), line]);
              if (isElectron) store.pushLog(line, 'info');
              // eslint-disable-next-line no-void
              void j;
            }, j * 160);
          });
        }
      }
      if (p >= 100) {
        stopTimer();
        setStages((prev) => prev.map((s) => ({ ...s, status: 'done' })));
        setLaunchDone(true);
        setLastLaunch({ at: new Date().toLocaleTimeString('ru-RU').slice(0, 5), duration: Date.now() - startedAt + 3200 });
        setLaunchLogs((prev) => [...prev, 'Мир загружен · добро пожаловать в Obsidian']);
        store.pushLog('Демо-сборка завершена успешно', 'ok');
      }
    }, 70);
  }, [store, version, bridge, toast]);

  const cancelLaunch = () => {
    stopTimer();
    bridge?.abort?.();
    setLaunchOpen(false);
    store.pushLog('Запуск отменён пользователем', 'warn');
  };

  const enterGame = () => {
    setLaunchOpen(false);
    setView('game');
  };

  useEffect(() => () => stopTimer(), []);

  if (view === 'game') {
    return (
      <div className="app app--game">
        <TitleBar version={APP_VERSION} />
        <GameView store={store} onExit={() => setView('play')} fps={fps} ping={ping} />
        <div className="toasts">
          {toasts.map((t) => (
            <div key={t.id} className="toast">
              {t.text}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <TitleBar version={APP_VERSION} />
      <div className="shell">
        <Sidebar view={view} setView={setView} profile={store.profile} enabledCount={store.enabledCount} version={version} />
        <main className="content">
          {view === 'play' && (
            <PlayView
              store={store}
              versions={versions}
              version={version}
              setVersion={setVersion}
              onPlay={startLaunch}
              onOpenGame={() => setView('game')}
              javaInfo={javaInfo}
              javaChecking={javaChecking}
              onCheckJava={checkJava}
              launchInfo={lastLaunch}
              toast={toast}
            />
          )}
          {view === 'client' && <ClientView store={store} onOpenGame={() => setView('game')} toast={toast} />}
          {view === 'settings' && (
            <SettingsView store={store} javaInfo={javaInfo} javaChecking={javaChecking} onCheckJava={checkJava} toast={toast} versionCount={versions.length} />
          )}
          {view === 'logs' && <LogsView store={store} toast={toast} />}
        </main>
      </div>

      <LaunchOverlay
        open={launchOpen}
        version={version}
        percent={percent}
        stages={stages}
        logs={launchLogs}
        done={launchDone}
        error={launchError}
        ram={store.settings.ram}
        java={javaInfo?.found ? String(javaInfo.major) : '—'}
        real={realLaunch}
        onCancel={cancelLaunch}
        onEnterGame={enterGame}
        onClose={() => setLaunchOpen(false)}
      />

      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
