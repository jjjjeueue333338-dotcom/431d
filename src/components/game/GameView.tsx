import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MODULES } from '../../data/modules';
import type { AppStore } from '../../lib/store';
import { Icon, PixelItem, PlayerSprite } from '../ui';
import { Hud, type Enemy, type HudPos, type Note } from './Hud';
import { PulseMenu } from './PulseMenu';

const FACINGS = ['юг (+Z)', 'запад (−X)', 'север (−Z)', 'восток (+X)'];

interface Hit {
  id: number;
  x: number;
  y: number;
  dmg: number;
  crit: boolean;
}

const POS_KEY = 'obsidian.hudpos.v2';

export function GameView({ store, onExit, fps, ping }: { store: AppStore; onExit: () => void; fps: number; ping: number }) {
  const [menuOpen, setMenuOpen] = useState(true);
  const [editor, setEditor] = useState(false);
  const [pressed, setPressed] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Note[]>([]);
  const [hp, setHp] = useState(17);
  const [hunger, setHunger] = useState(15);
  const [xp, setXp] = useState(62);
  const [coords, setCoords] = useState({ x: 128, y: 71, z: -342 });
  const [zoomHeld, setZoomHeld] = useState(false);
  const [mouse, setMouse] = useState({ x: 0, y: 0 });
  const [swing, setSwing] = useState(false);
  const [hurt, setHurt] = useState(false);
  const [jumps, setJumps] = useState<number[]>([]);
  const [hits, setHits] = useState<Hit[]>([]);
  const [cps, setCps] = useState({ left: 0, right: 0 });
  const [hudPos, setHudPos] = useState<HudPos>(() => {
    try {
      return JSON.parse(localStorage.getItem(POS_KEY) || '{}');
    } catch {
      return {};
    }
  });
  const [enemies, setEnemies] = useState<Enemy[]>([
    { id: 'e1', nick: 'Steve_2011', x: 32, y: 42, health: 16, model: 'steve', dist: 4.2 },
    { id: 'e2', nick: 'Alex_PvP', x: 70, y: 47, health: 12, model: 'alex', dist: 6.8 },
  ]);

  const clicks = useRef({ left: [] as number[], right: [] as number[] });
  const noteId = useRef(1);
  const hitId = useRef(1);
  const stageRef = useRef<HTMLDivElement>(null);

  const isOn = (id: string) => !!store.mods[id]?.on;
  const val = (id: string, key: string, fallback: any) => store.mods[id]?.values?.[key] ?? fallback;
  const setHud = useCallback(
    (id: string, p: { dx: number; dy: number }) => {
      setHudPos((prev) => {
        const next = { ...prev, [id]: p };
        try {
          localStorage.setItem(POS_KEY, JSON.stringify(next));
        } catch {
          /* ignore */
        }
        return next;
      });
    },
    [],
  );

  const pushNote = useCallback((title: string, text: string, on: boolean) => {
    const id = noteId.current++;
    setNotes((prev) => [...prev.slice(-3), { id, title, text, on }]);
    setTimeout(() => setNotes((prev) => prev.filter((n) => n.id !== id)), Number(store.mods.island?.values?.duration ?? 2200));
  }, [store]);

  /* ── Клавиатура ──────────────────────────────────────────────────────── */
  useEffect(() => {
    const typing = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
    };
    const down = (e: KeyboardEvent) => {
      if (typing(e.target)) return;

      if (e.code === 'ShiftRight') {
        e.preventDefault();
        setMenuOpen((v) => !v);
        return;
      }
      if (e.code === 'Escape') {
        if (menuOpen) setMenuOpen(false);
        else if (editor) setEditor(false);
        else onExit();
        return;
      }
      if (menuOpen) return;

      setPressed((prev) => new Set(prev).add(e.code));
      if (e.code === 'KeyC') setZoomHeld(true);
      if (e.code === 'KeyH') setEditor((v) => !v);
      if (e.code === 'Space') {
        const id = Date.now();
        setJumps((prev) => [...prev.slice(-4), id]);
        setTimeout(() => setJumps((prev) => prev.filter((j) => j !== id)), Number(val('jumpcircles', 'duration', 700)));
      }

      const label = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      const mod = MODULES.find((m) => store.mods[m.id]?.key === label);
      if (mod && !menuOpen) {
        store.toggleMod(mod.id);
        pushNote(mod.name, store.mods[mod.id]?.on ? 'выключено' : 'включено', !store.mods[mod.id]?.on);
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
  }, [store, menuOpen, editor, onExit, pushNote]);

  /* ── CPS ─────────────────────────────────────────────────────────────── */
  useEffect(() => {
    const t = setInterval(() => {
      const now = Date.now();
      const l = clicks.current.left.filter((x) => now - x < 1000).length;
      const r = clicks.current.right.filter((x) => now - x < 1000).length;
      setCps({ left: l, right: r });
    }, 200);
    return () => clearInterval(t);
  }, []);

  /* ── Симуляция мира ──────────────────────────────────────────────────── */
  useEffect(() => {
    const t = setInterval(() => {
      setEnemies((prev) =>
        prev.map((e) => {
          const next = e.health - Math.random() * 1.6;
          return { ...e, health: next < 3 ? 20 : next, dist: Math.max(2.4, Math.min(9, e.dist + (Math.random() - 0.5) * 0.6)) };
        }),
      );
      setCoords((c) => ({ x: c.x + Math.round((Math.random() - 0.5) * 2), y: c.y, z: c.z + Math.round((Math.random() - 0.5) * 2) }));
      setHp((h) => Math.max(6, Math.min(20, h + (Math.random() > 0.6 ? 1 : -1))));
      setXp((v) => (v + 1) % 100);
    }, 2600);
    return () => clearInterval(t);
  }, []);

  /* «Получение урона» — виньетка, если Render Tweaks не выключил тряску */
  useEffect(() => {
    if (val('rendertweaks', 'hurtcam', true)) return;
    return undefined;
  }, [store.mods]);

  useEffect(() => {
    const t = setInterval(() => {
      if (val('rendertweaks', 'hurtcam', true)) return;
      setHurt(true);
      setTimeout(() => setHurt(false), 260);
    }, 9000);
    return () => clearInterval(t);
  }, [store.mods]);

  /* ── Атака по клику ──────────────────────────────────────────────────── */
  const handleClick = (button: number) => {
    const now = Date.now();
    if (button === 2) {
      clicks.current.right.push(now);
      return;
    }
    clicks.current.left.push(now);
    if (isOn('animations')) {
      setSwing(true);
      setTimeout(() => setSwing(false), 200);
    }
    const target = enemies[0];
    const crit = Math.random() > 0.6;
    const dmg = +(Math.random() * 4 + (crit ? 3 : 0.5)).toFixed(1);
    const id = hitId.current++;
    setHits((prev) => [...prev.slice(-8), { id, x: target.x, y: target.y, dmg, crit }]);
    setTimeout(() => setHits((prev) => prev.filter((h) => h.id !== id)), 1200);
    setEnemies((prev) => prev.map((e, i) => (i === 0 ? { ...e, health: Math.max(1, e.health - dmg) } : e)));
  };

  /* ── Эффекты ─────────────────────────────────────────────────────────── */
  const filters = useMemo(() => {
    const f: string[] = [];
    if (isOn('fullbright')) {
      const gamma = Number(val('fullbright', 'gamma', 8));
      f.push(`brightness(${(1 + gamma / 22).toFixed(2)})`, 'saturate(1.06)');
    }
    if (isOn('fluid')) f.push('contrast(1.02)');
    return f.join(' ') || 'none';
  }, [store.mods]);

  const zoom = zoomHeld ? 40 / Number(val('zoom', 'fov', 25)) : 1;
  const freeMult = isOn('freelook') ? 2.4 : 1;

  const time = String(val('timechanger', 'time', 'Закат'));
  const night = isOn('timechanger') && (time === 'Ночь' || time === 'Утро');
  const scene = night ? './scene-dusk.jpg' : './hero-day.jpg';

  const aspect = (() => {
    if (!isOn('aspect')) return null;
    const mode = String(val('aspect', 'mode', '4:3'));
    return mode === 'Своё' ? Number(val('aspect', 'custom', 1.45)) : mode === '4:3' ? 4 / 3 : mode === '21:9' ? 21 / 9 : 16 / 9;
  })();

  const hitboxMode = isOn('hitbox') ? String(val('hitbox', 'mode', 'Обводка')) : null;
  const espMode = isOn('targetesp') ? String(val('targetesp', 'mode', 'Glow')) : null;
  const espColor = String(val('targetesp', 'color', '#a78bfa'));
  const trailColor = String(val('trails', 'color', '#a78bfa'));
  const cosmeticsOn = (id: string) => isOn(id);

  const worldParticles = isOn('worldparticles') ? String(val('worldparticles', 'mode', 'Снег')) : 'Нет';
  const crosshairStyle = isOn('crosshair') ? String(val('crosshair', 'style', 'Крест')) : 'Vanilla';
  const chColor = String(val('crosshair', 'color', '#ffffff'));

  return (
    <div
      className={`game ${menuOpen ? 'has-menu' : ''} ${editor ? 'is-editor' : ''}`}
      ref={stageRef}
      onPointerDown={(e) => {
        if (menuOpen || editor) return;
        setPressed((prev) => new Set(prev).add(e.button === 2 ? 'RMB' : 'LMB'));
        handleClick(e.button);
      }}
      onPointerUp={(e) =>
        setPressed((prev) => {
          const next = new Set(prev);
          next.delete(e.button === 2 ? 'RMB' : 'LMB');
          return next;
        })
      }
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
          transform: `scale(${zoom}) translate3d(${mouse.x * -12 * freeMult}px, ${mouse.y * -8 * freeMult}px, 0)`,
        }}
      >
        <img className="game__scene" src={scene} alt="" draggable={false} />
        {isOn('timechanger') && (
          <div
            className="game__tint"
            style={{
              background:
                time === 'День'
                  ? 'rgba(255,240,200,.10)'
                  : time === 'Закат'
                    ? 'linear-gradient(180deg, rgba(255,140,60,.18), rgba(140,60,200,.16))'
                    : time === 'Утро'
                      ? 'linear-gradient(180deg, rgba(120,200,255,.14), rgba(255,220,180,.10))'
                      : 'linear-gradient(180deg, rgba(20,20,70,.42), rgba(40,20,80,.32))',
            }}
          />
        )}
        {isOn('worldcustomizer') && Number(val('worldcustomizer', 'fog', 30)) > 0 && (
          <div className="game__fog" style={{ opacity: Number(val('worldcustomizer', 'fog', 30)) / 100 }} />
        )}
      </div>

      {/* ── Соотношение сторон ─────────────────────────────────────── */}
      {aspect && (
        <>
          <div className="aspect-bar aspect-bar--h" />
          <div className="aspect-bar aspect-bar--v" />
        </>
      )}

      <div className="game__vignette" />
      {hurt && !val('rendertweaks', 'hurtcam', true) && <div className="game__hurt" />}
      {isOn('fluid') && (val('fluid', 'lava', true) || val('fluid', 'water', true)) && <div className="game__fluid" />}
      <div className="game__scanlines" />

      {/* ── Частицы мира ──────────────────────────────────────────── */}
      {worldParticles !== 'Нет' && (
        <div className={`game__wp wp--${worldParticles.toLowerCase()}`} style={{ opacity: Number(val('worldparticles', 'density', 40)) / 100 }}>
          {Array.from({ length: 42 }).map((_, i) => (
            <span key={i} style={{ ['--i' as any]: i }} />
          ))}
        </div>
      )}

      {/* ── Предикшн траектории ───────────────────────────────────── */}
      {isOn('predictions') && (
        <svg className="predict" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M50 58 Q56 40 66 34" fill="none" stroke={String(val('predictions', 'color', '#7cf03c'))} strokeWidth={Number(val('predictions', 'width', 2)) / 10} strokeDasharray="2 1.6" opacity="0.85" />
          <circle cx="66" cy="34" r="0.9" fill={String(val('predictions', 'color', '#7cf03c'))} />
        </svg>
      )}

      {/* ── Трассеры ──────────────────────────────────────────────── */}
      {isOn('tracers') && (
        <svg className="tracers">
          {enemies.map((e) => (
            <line
              key={e.id}
              x1="50%"
              y1="62%"
              x2={`${e.x}%`}
              y2={`${e.y + 6}%`}
              stroke={String(val('tracers', 'color', '#39d0ff'))}
              strokeWidth="1.4"
              strokeDasharray={String(val('tracers', 'mode', 'Линия')) === 'Пунктир' ? '6 5' : undefined}
              opacity={0.8}
            />
          ))}
        </svg>
      )}

      {/* ── Сущности ──────────────────────────────────────────────── */}
      <div className="entities">
        {enemies.map((e, i) => {
          const hit = i === 0 ? hits[hits.length - 1] : undefined;
          return (
            <div
              key={e.id}
              className={`entity ${espMode ? `entity--esp esp-${espMode.toLowerCase()}` : ''} ${hitboxMode ? 'has-hitbox' : ''}`}
              style={{
                left: `${e.x}%`,
                top: `${e.y}%`,
                ['--esp' as any]: espColor,
                ['--hitbox' as any]: String(val('hitbox', 'color', '#a78bfa')),
                animationDuration: `${9 + i * 3}s`,
                animationDelay: `${i * 1.4}s`,
              }}
            >
              <div className={`entity__box ${hit ? 'is-hit' : ''}`} style={{ ['--hitcolor' as any]: String(val('hitcolor', 'color', '#ff4d6d')) }}>
                <PlayerSprite nick={e.nick} width={82} health={e.health / 20} model={e.model} />
                {espMode && <span className="entity__outline" />}
                {hitboxMode && <span className={`entity__hitbox hb-${hitboxMode === 'Уголки' ? 'corner' : hitboxMode === 'Заливка' ? 'fill' : 'box'}`} />}
                {isOn('nametags') && (
                  <div className="entity__tag" style={{ transform: `scale(${Number(val('nametags', 'scale', 1))})` }}>
                    <span className="entity__tag-name" style={{ color: String(val('nametags', 'color', '#ffffff')) }}>
                      {e.nick}
                    </span>
                    {val('nametags', 'hp', true) && (
                      <span className="entity__tag-hp">
                        <i style={{ width: `${(e.health / 20) * 100}%` }} />
                      </span>
                    )}
                    {val('nametags', 'dist', false) && <span className="entity__tag-num">{e.dist.toFixed(1)}м</span>}
                  </div>
                )}
                {hit && (
                  <div className={`hitbubble ${hit.crit ? 'is-crit' : ''}`} style={{ ['--bubble' as any]: String(val('hitbubble', 'color', '#39d0ff')) }} />
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Свой персонаж (3-е лицо) + косметика ──────────────────── */}
      <div className="self">
        {cosmeticsOn('trails') && (
          <span
            className={`selftrail trail-${String(val('trails', 'mode', 'Glow')).toLowerCase().replace(/[^a-zа-я0-9]/g, '')}`}
            style={{ ['--trail' as any]: trailColor, ['--trail-w' as any]: `${Number(val('trails', 'width', 3))}px`, height: `${Number(val('trails', 'length', 60))}px` }}
          />
        )}
        <div className="self__body">
          {cosmeticsOn('wings') && (
            <span className="coswings" style={{ ['--cos' as any]: String(val('wings', 'color', '#ffffff')) }}>
              <i className="coswings__l" />
              <i className="coswings__r" />
            </span>
          )}
          {cosmeticsOn('cloak') && <span className="coscloak" style={{ ['--cos' as any]: String(val('cloak', 'color', '#a78bfa')) }} />}
          {cosmeticsOn('backpack') && <span className="cosbackpack" style={{ ['--cos' as any]: String(val('backpack', 'color', '#8a5a2b')) }} />}
          <PlayerSprite nick={store.profile.nick} width={64} health={hp / 20} model={store.profile.model} />
          {cosmeticsOn('chinahat') && (
            <span
              className={`coshat ${val('chinahat', 'rainbow', false) ? 'is-rainbow' : ''}`}
              style={{ ['--cos' as any]: String(val('chinahat', 'color', '#ff5ec4')), ['--hat-size' as any]: Number(val('chinahat', 'size', 1)), top: `${-8 - Number(val('chinahat', 'height', 1)) * 3}px` }}
            />
          )}
          {cosmeticsOn('nimbus') && (
            <span
              className={`cosnimbus ${val('nimbus', 'spin', true) ? 'is-spin' : ''}`}
              style={{ ['--cos' as any]: String(val('nimbus', 'color', '#ffd166')), ['--nim-size' as any]: Number(val('nimbus', 'size', 1)) }}
            />
          )}
          {cosmeticsOn('pet') && <span className="cospet" style={{ ['--cos' as any]: String(val('pet', 'color', '#39d0ff')) }} />}
        </div>
        <span className="self__label">вы · 3-е лицо</span>
        {jumps.map((id) => (
          <span
            key={id}
            className={`jumpring jumpring--${String(val('jumpcircles', 'mode', 'Оба')).toLowerCase().replace(/[^a-zа-я0-9]/g, '')}`}
            style={{ ['--ring' as any]: String(val('jumpcircles', 'color', '#a78bfa')), ['--ring-size' as any]: `${Number(val('jumpcircles', 'size', 60))}px`, animationDuration: `${Number(val('jumpcircles', 'duration', 700))}ms` }}
          />
        ))}
      </div>

      {/* ── Метки ─────────────────────────────────────────────────── */}
      {isOn('markers') && val('markers', 'death', true) && (
        <div className="marker" style={{ ['--marker' as any]: String(val('markers', 'color', '#ff4d6d')) }}>
          <span className="marker__dot" />
          <span className="marker__text">смерть · 34 м</span>
        </div>
      )}
      {isOn('markers') && val('markers', 'beacon', true) && (
        <div className="beacon" style={{ ['--marker' as any]: String(val('markers', 'color', '#ff4d6d')) }}>
          {val('markers', 'beam', true) && <span className="beacon__beam" />}
          <span className="beacon__dot" />
        </div>
      )}

      {/* ── Урон цифрами и частицы ────────────────────────────────── */}
      <div className="hitfx">
        {hits.map((h) => (
          <div key={h.id} className="hitfx__item" style={{ left: `${h.x}%`, top: `${h.y - 10}%` }}>
            {isOn('damagenumbers') && (
              <span className={`dmg ${h.crit ? 'is-crit' : ''}`} style={{ ['--dmg' as any]: h.crit ? String(val('damagenumbers', 'crit', '#ff4d6d')) : String(val('damagenumbers', 'normal', '#ffd166')), animationDuration: `${Number(val('damagenumbers', 'lifetime', 900))}ms` }}>
                {h.crit ? '✧ ' : ''}
                {h.dmg}
              </span>
            )}
            {isOn('particles') && (
              <span className="pspark">
                {Array.from({ length: Number(val('particles', 'count', 14)) }).map((_, i) => (
                  <i
                    key={i}
                    style={{
                      ['--ang' as any]: `${(360 / Number(val('particles', 'count', 14))) * i}deg`,
                      ['--pc' as any]: h.crit ? String(val('particles', 'critColor', '#ff4d6d')) : String(val('particles', 'color', '#a78bfa')),
                      ['--psize' as any]: `${6 * Number(val('particles', 'size', 1))}px`,
                    }}
                  />
                ))}
              </span>
            )}
          </div>
        ))}
      </div>

      {/* ── Прицел ────────────────────────────────────────────────── */}
      <div className={`crosshair ch-${crosshairStyle.toLowerCase()} ${hits.length ? 'is-hit' : ''}`} style={{ ['--ch' as any]: chColor, ['--ch-size' as any]: `${Number(val('crosshair', 'size', 14))}px`, ['--ch-gap' as any]: `${Number(val('crosshair', 'gap', 3))}px` }}>
        <span />
        <span />
        <i />
        <b className="ch-hit" />
      </div>

      {/* ── Рука с предметом ──────────────────────────────────────── */}
      {isOn('animations') && (
        <div
          className={`hand ${swing ? 'is-swing' : ''} hand--${String(val('animations', 'style', 'Smooth')).toLowerCase().replace(/[^a-z0-9]/g, '')}`}
          style={{
            transform: `translate(${Number(val('customhand', 'posX', 0))}px, ${Number(val('customhand', 'posY', 0))}px) scale(${Number(val('customhand', 'scale', 1))}) rotate(${Number(val('customhand', 'rotate', -14))}deg)`,
          }}
        >
          <PixelItem item="sword" size={112} />
        </div>
      )}

      <Hud
        store={store}
        fps={fps}
        ping={ping}
        pressed={pressed}
        enemies={enemies}
        hp={hp}
        hunger={hunger}
        saturation={18}
        xp={xp}
        coords={coords}
        facing={FACINGS[0]}
        cps={cps}
        notes={notes}
        editor={editor}
        pos={hudPos}
        setPos={setHud}
      />

      {/* ── Верхняя панель ────────────────────────────────────────── */}
      <div className="game__topbar">
        <button type="button" className="game__exit" onClick={onExit}>
          <Icon name="back" size={14} /> Лаунчер
        </button>
        <div className="game__hints">
          <span>
            <kbd>RShift</kbd> меню
          </span>
          <span>
            <kbd>ЛКМ</kbd> удар
          </span>
          <span>
            <kbd>C</kbd> зум
          </span>
          <span>
            <kbd>Space</kbd> прыжок
          </span>
        </div>
        {!menuOpen && (
          <button type="button" className="game__openbtn" onClick={() => setMenuOpen(true)}>
            <Icon name="grid" size={13} /> Меню
          </button>
        )}
      </div>

      {editor && (
        <div className="editor-bar">
          <span>
            <Icon name="grid" size={13} /> HUD Editor — перетаскивайте элементы
          </span>
          <button
            type="button"
            onClick={() => {
              setHudPos({});
              localStorage.removeItem(POS_KEY);
            }}
          >
            Сброс
          </button>
          <button type="button" className="is-primary" onClick={() => setEditor(false)}>
            Готово
          </button>
        </div>
      )}

      {menuOpen && <PulseMenu store={store} onClose={() => setMenuOpen(false)} hudEditor={editor} toggleHudEditor={() => setEditor((v) => !v)} />}
    </div>
  );
}
