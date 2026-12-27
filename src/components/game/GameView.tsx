import { useEffect, useMemo, useRef, useState } from 'react';
import { MODULES } from '../../data/modules';
import type { AppStore } from '../../lib/store';
import { Icon, PlayerSprite } from '../ui';
import { ClickGUI } from './ClickGUI';
import { Hud, type Enemy } from './Hud';

interface Toast {
  id: number;
  text: string;
  on: boolean;
}

const FACINGS = ['юг (+Z)', 'запад (−X)', 'север (−Z)', 'восток (+X)'];

export function GameView({ store, onExit, fps, ping }: { store: AppStore; onExit: () => void; fps: number; ping: number }) {
  const [guiOpen, setGuiOpen] = useState(true);
  const [pressed, setPressed] = useState<Set<string>>(new Set());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [hp, setHp] = useState(17);
  const [hunger, setHunger] = useState(15);
  const [xp, setXp] = useState(62);
  const [coords, setCoords] = useState({ x: 128, y: 71, z: -342 });
  const [facingIdx, setFacingIdx] = useState(0);
  const [zoomHeld, setZoomHeld] = useState(false);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [enemies, setEnemies] = useState<Enemy[]>([
    { id: 'e1', nick: 'Steve_2011', x: 30, y: 40, health: 16, model: 'steve', dist: 4.2 },
    { id: 'e2', nick: 'Alex_PvP', x: 70, y: 46, health: 12, model: 'alex', dist: 6.8 },
  ]);
  const toastId = useRef(1);
  const stageRef = useRef<HTMLDivElement>(null);

  const isOn = (id: string) => !!store.mods[id]?.on;
  const val = (id: string, key: string, fallback: any) => store.mods[id]?.values?.[key] ?? fallback;

  const notify = (text: string, on: boolean) => {
    const id = toastId.current++;
    setToasts((prev) => [...prev.slice(-4), { id, text, on }]);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 2200);
  };

  /* ── Клавиатура: бинды модулей, зум, GUI ─────────────────────────────── */
  useEffect(() => {
    const isTyping = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
    };
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target)) return;
      setPressed((prev) => new Set(prev).add(e.code));

      if (e.code === 'ShiftRight') {
        e.preventDefault();
        setGuiOpen((v) => !v);
        return;
      }
      if (e.code === 'Escape') {
        if (guiOpen) setGuiOpen(false);
        else onExit();
        return;
      }
      if (e.code === 'KeyC') setZoomHeld(true);

      const label = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      const mod = MODULES.find((m) => store.mods[m.id]?.key === label);
      if (mod) {
        store.toggleMod(mod.id);
        notify(mod.name, !store.mods[mod.id]?.on);
      }
    };
    const up = (e: KeyboardEvent) => {
      setPressed((prev) => {
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
      if (e.code === 'KeyC') setZoomHeld(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, [store, guiOpen, onExit]);

  /* ── Мышь ────────────────────────────────────────────────────────────── */
  const mouseBtn = (code: string, down: boolean) =>
    setPressed((prev) => {
      const next = new Set(prev);
      if (down) next.add(code);
      else next.delete(code);
      return next;
    });

  /* ── Симуляция мира ──────────────────────────────────────────────────── */
  useEffect(() => {
    const t = setInterval(() => {
      setEnemies((prev) =>
        prev.map((e) => {
          const dmg = Math.random() * 2.4;
          const next = e.health - dmg < 2 ? 20 : e.health - dmg;
          return { ...e, health: next, dist: Math.max(2.4, Math.min(9, e.dist + (Math.random() - 0.5) * 0.6)) };
        }),
      );
      setCoords((c) => ({ x: c.x + Math.round((Math.random() - 0.5) * 2), y: c.y, z: c.z + Math.round((Math.random() - 0.5) * 2) }));
      setHp((h) => Math.max(6, Math.min(20, h + (Math.random() > 0.75 ? 1 : 0))));
      setXp((v) => (v + 1) % 100);
    }, 2600);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!pressed.has('KeyW')) return;
    const t = setInterval(() => {
      setCoords((c) => ({ ...c, z: c.z - 1 }));
      setFacingIdx((i) => i);
    }, 380);
    return () => clearInterval(t);
  }, [pressed]);

  /* ── Визуальные эффекты ──────────────────────────────────────────────── */
  const time = String(val('timechanger', 'time', 'Закат'));
  const nightScene = isOn('timechanger') && time === 'Ночь';

  const filters = useMemo(() => {
    const f: string[] = [];
    if (isOn('fullbright')) f.push('brightness(1.42)', 'saturate(1.06)');
    if (isOn('xray')) f.push('grayscale(1)', 'contrast(1.45)', 'brightness(1.15)');
    if (isOn('motionblur')) f.push(`blur(${(Number(val('motionblur', 'strength', 4)) * 0.16).toFixed(2)}px)`);
    return f.join(' ') || 'none';
  }, [store.mods]);

  const zoom = zoomHeld ? 1.45 : isOn('zoom') ? 1.08 : 1;

  const espMode = isOn('esp') ? String(val('esp', 'mode', 'Box')) : null;
  const espColor = (() => {
    const c = String(val('esp', 'color', 'Акцент'));
    return c === 'Красный' ? '#ff4d6d' : c === 'Лайм' ? '#7cf03c' : c === 'Белый' ? '#ffffff' : 'var(--accent)';
  })();

  return (
    <div
      className={`game ${guiOpen ? 'has-gui' : ''}`}
      ref={stageRef}
      onPointerDown={(e) => mouseBtn(e.button === 2 ? 'RMB' : 'LMB', true)}
      onPointerUp={(e) => mouseBtn(e.button === 2 ? 'RMB' : 'LMB', false)}
      onPointerLeave={() => {
        mouseBtn('LMB', false);
        mouseBtn('RMB', false);
      }}
      onContextMenu={(e) => e.preventDefault()}
      onMouseMove={(e) => {
        const r = stageRef.current?.getBoundingClientRect();
        if (!r) return;
        setMouse({ x: (e.clientX - r.left) / r.width - 0.5, y: (e.clientY - r.top) / r.height - 0.5 });
      }}
    >
      {/* ── Сцена ──────────────────────────────────────────────────── */}
      <div
        className="game__scene-wrap"
        style={{
          filter: filters,
          transform: `scale(${zoom}) translate3d(${mouse.x * -14}px, ${mouse.y * -10}px, 0)`,
        }}
      >
        <img className="game__scene" src={nightScene ? './scene-dusk.jpg' : './hero-day.jpg'} alt="" draggable={false} />
        {isOn('timechanger') && time === 'День' && <div className="game__tint" style={{ background: 'rgba(255,240,200,.14)' }} />}
        {isOn('timechanger') && time === 'Закат' && <div className="game__tint" style={{ background: 'linear-gradient(180deg, rgba(255,140,60,.18), rgba(140,60,200,.18))' }} />}
        {isOn('xray') && <div className="game__tint" style={{ background: 'rgba(0,255,190,.10)' }} />}
        {isOn('ambience') && <div className="game__fog" />}
      </div>
      <div className="game__vignette" />
      <div className="game__scanlines" />

      {/* ── Трассеры ──────────────────────────────────────────────── */}
      {isOn('tracers') && (
        <svg className="tracers">
          {enemies.map((e) => (
            <line key={e.id} x1="50%" y1="62%" x2={`${e.x}%`} y2={`${e.y + 6}%`} stroke={espColor} strokeWidth="1.4" strokeDasharray="6 5" opacity={0.8} />
          ))}
        </svg>
      )}

      {/* ── Сущности ──────────────────────────────────────────────── */}
      <div className="entities">
        {enemies.map((e, i) => (
          <div
            key={e.id}
            className={`entity ${espMode ? `entity--esp esp-${espMode.toLowerCase()}` : ''}`}
            style={{
              left: `${e.x}%`,
              top: `${e.y}%`,
              ['--esp' as any]: espColor,
              animationDuration: `${9 + i * 3}s`,
              animationDelay: `${i * 1.4}s`,
            }}
          >
            <div className="entity__box">
              <PlayerSprite nick={e.nick} width={82} health={e.health / 20} model={e.model} />
              {espMode && <span className="entity__outline" />}
              {isOn('nametags') && (
                <div className="entity__tag" style={{ transform: `scale(${Number(val('nametags', 'scale', 1))})` }}>
                  <span className="entity__tag-name">{e.nick}</span>
                  <span className="entity__tag-hp">
                    <i style={{ width: `${(e.health / 20) * 100}%` }} />
                  </span>
                  <span className="entity__tag-num">{e.health.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* ── Прицел ────────────────────────────────────────────────── */}
      <div className="crosshair">
        <span />
        <span />
      </div>

      {/* ── HUD ───────────────────────────────────────────────────── */}
      <Hud
        store={store}
        fps={fps}
        ping={ping}
        pressed={pressed}
        enemies={enemies}
        hp={hp}
        hunger={hunger}
        xp={xp}
        coords={coords}
        facing={FACINGS[facingIdx]}
      />

      {/* ── Уведомления о модулях ─────────────────────────────────── */}
      <div className="gametoasts">
        {toasts.map((t) => (
          <div key={t.id} className={`gametoast ${t.on ? 'is-on' : 'is-off'}`}>
            <span className="gametoast__dot" />
            <span className="gametoast__name">{t.text}</span>
            <span className="gametoast__state">{t.on ? 'включён' : 'выключен'}</span>
          </div>
        ))}
      </div>

      {/* ── Верхняя подсказка ─────────────────────────────────────── */}
      <div className="game__topbar">
        <button type="button" className="game__exit" onClick={onExit}>
          <Icon name="back" size={14} /> Лаунчер
        </button>
        <div className="game__hints">
          <span>
            <kbd>RShift</kbd> ClickGUI
          </span>
          <span>
            <kbd>C</kbd> зум
          </span>
          <span>
            <kbd>ESC</kbd> выход
          </span>
        </div>
        {!guiOpen && (
          <button type="button" className="game__openbtn" onClick={() => setGuiOpen(true)}>
            <Icon name="grid" size={13} /> Меню модулей
          </button>
        )}
      </div>

      {guiOpen && <ClickGUI store={store} onClose={() => setGuiOpen(false)} />}
    </div>
  );
}
