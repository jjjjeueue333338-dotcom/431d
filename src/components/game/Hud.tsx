import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { MODULES } from '../../data/modules';
import type { AppStore } from '../../lib/store';
import { Icon, PixelItem } from '../ui';

export interface Enemy {
  id: string;
  nick: string;
  x: number;
  y: number;
  health: number;
  model: 'steve' | 'alex';
  dist: number;
}

export interface Note {
  id: number;
  title: string;
  text: string;
  on: boolean;
}

export type HudPos = Record<string, { dx: number; dy: number }>;

const HOTBAR = [
  { item: 'sword', count: 1, dur: 0.74 },
  { item: 'pickaxe', count: 1, dur: 0.52 },
  { item: 'block', count: 64, dur: 1 },
  { item: 'apple', count: 12, dur: 1 },
  { item: 'gapple', count: 3, dur: 1 },
  { item: 'bread', count: 24, dur: 1 },
  { item: 'pearl', count: 16, dur: 1 },
  { item: 'block', count: 64, dur: 1 },
  { item: 'pickaxe', count: 1, dur: 0.91 },
];

function Heart({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 9 9" width="9" height="9" shapeRendering="crispEdges" className={`heart ${filled ? '' : 'is-empty'}`}>
      {filled ? (
        <>
          <rect x="1" y="1" width="7" height="4" fill="#ff4040" />
          <rect x="0" y="2" width="9" height="2" fill="#ff4040" />
          <rect x="2" y="5" width="5" height="2" fill="#ff4040" />
          <rect x="3.5" y="7" width="2" height="1" fill="#ff4040" />
          <rect x="2" y="2" width="2" height="1" fill="#ff9d9d" />
        </>
      ) : (
        <>
          <rect x="1" y="1" width="7" height="4" fill="#2b2b33" />
          <rect x="0" y="2" width="9" height="2" fill="#2b2b33" />
          <rect x="2" y="5" width="5" height="2" fill="#2b2b33" />
          <rect x="3.5" y="7" width="2" height="1" fill="#2b2b33" />
        </>
      )}
    </svg>
  );
}

export function Hud({
  store,
  fps,
  ping,
  pressed,
  enemies,
  hp,
  hunger,
  saturation,
  xp,
  coords,
  facing,
  cps,
  notes,
  editor,
  pos,
  setPos,
}: {
  store: AppStore;
  fps: number;
  ping: number;
  pressed: Set<string>;
  enemies: Enemy[];
  hp: number;
  hunger: number;
  saturation: number;
  xp: number;
  coords: { x: number; y: number; z: number };
  facing: string;
  cps: { left: number; right: number };
  notes: Note[];
  editor: boolean;
  pos: HudPos;
  setPos: (id: string, p: { dx: number; dy: number }) => void;
}) {
  const isOn = (id: string) => !!store.mods[id]?.on;
  const val = (id: string, key: string, fallback: any) => store.mods[id]?.values?.[key] ?? fallback;

  const [drag, setDrag] = useState<{ id: string; sx: number; sy: number; dx: number; dy: number } | null>(null);
  const dragRef = useRef(drag);
  dragRef.current = drag;

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      setPos(d.id, { dx: Math.round(d.dx + e.clientX - d.sx), dy: Math.round(d.dy + e.clientY - d.sy) });
    };
    const up = () => setDrag(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [drag, setPos]);

  const w = (id: string) => {
    const p = pos[id] ?? { dx: 0, dy: 0 };
    return {
      style: {
        marginLeft: p.dx,
        marginTop: p.dy,
        ...(editor ? { pointerEvents: 'auto' as const, cursor: 'grab' } : {}),
      },
      onPointerDown: (e: RPointerEvent) => {
        if (!editor) return;
        e.preventDefault();
        setDrag({ id, sx: e.clientX, sy: e.clientY, dx: p.dx, dy: p.dy });
      },
    };
  };

  const streamer = isOn('streamer');
  const nick = streamer && val('streamer', 'nick', true) ? 'Player' : store.profile.nick;
  const coordsText = streamer && val('streamer', 'coords', true) ? 'скрыто' : `${coords.x} / ${coords.y} / ${coords.z}`;
  const target = enemies[0];
  const activeBinds = MODULES.filter((m) => store.mods[m.id]?.on && store.mods[m.id]?.key);

  return (
    <>
      {/* ── Watermark ─────────────────────────────────────────────── */}
      {isOn('watermark') && (
        <div className={`hud hud-watermark hud--${String(val('watermark', 'style', 'Pulse')).toLowerCase()}`} {...w('watermark')}>
          {(val('watermark', 'logo', true) as boolean) && (
            <span className="hud-watermark__logo">
              <Icon name="cube" size={13} />
              OBSIDIAN
            </span>
          )}
          {val('watermark', 'fps', true) && (
            <span className="stat">
              <em>FPS</em>
              {fps}
            </span>
          )}
          {val('watermark', 'ping', true) && (
            <span className="stat">
              <em>PING</em>
              {ping}ms
            </span>
          )}
          <span className="stat">
            <em>TPS</em>
            20.0
          </span>
        </div>
      )}

      {/* ── Keystrokes ────────────────────────────────────────────── */}
      {isOn('keystrokes') && (
        <div
          className={`hud hud-keys hud--${String(val('keystrokes', 'style', 'Классика')).toLowerCase()}`}
          {...w('keystrokes')}
          style={{ ...w('keystrokes').style, ['--ks' as any]: String(val('keystrokes', 'color', '#a78bfa')) }}
        >
          <div className="keysrow">
            <div className={`key ${pressed.has('KeyW') ? 'is-down' : ''}`}>W</div>
          </div>
          <div className="keysrow">
            <div className={`key ${pressed.has('KeyA') ? 'is-down' : ''}`}>A</div>
            <div className={`key ${pressed.has('KeyS') ? 'is-down' : ''}`}>S</div>
            <div className={`key ${pressed.has('KeyD') ? 'is-down' : ''}`}>D</div>
          </div>
          {val('keystrokes', 'space', true) && (
            <div className="keysrow">
              <div className={`key key--wide ${pressed.has('Space') ? 'is-down' : ''}`}>SPACE</div>
            </div>
          )}
          {val('keystrokes', 'mouse', true) && (
            <div className="keysrow">
              <div className={`key key--mouse ${pressed.has('LMB') ? 'is-down' : ''}`}>
                LMB<span className="key__cps">{cps.left}</span>
              </div>
              <div className={`key key--mouse ${pressed.has('RMB') ? 'is-down' : ''}`}>
                RMB<span className="key__cps">{cps.right}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── CPS ───────────────────────────────────────────────────── */}
      {isOn('cps') && (
        <div className="hud hud-cps" {...w('cps')} style={{ ['--ks' as any]: String(val('cps', 'color', '#a78bfa')), ...w('cps').style }}>
          {(String(val('cps', 'style', 'Право')) === 'Полоса' ? ['left', 'right'] : ['right']).map((side) => (
            <div key={side} className="cpsrow">
              <span>{side === 'left' ? 'LMB' : 'RMB'}</span>
              <strong>{side === 'left' ? cps.left : cps.right}</strong>
              {String(val('cps', 'style', 'Право')) === 'Полоса' && <i style={{ width: `${Math.min(100, (side === 'left' ? cps.left : cps.right) * 8)}%` }} />}
            </div>
          ))}
        </div>
      )}

      {/* ── Cooldowns ─────────────────────────────────────────────── */}
      {isOn('cooldowns') && (
        <div className="hud hud-cooldowns" {...w('cooldowns')}>
          {val('cooldowns', 'pearl', true) && (
            <div className="cdrow is-ready">
              <PixelItem item="pearl" size={20} />
              <span>Перл</span>
              <em>готов</em>
            </div>
          )}
          {val('cooldowns', 'gapple', true) && (
            <div className="cdrow">
              <PixelItem item="gapple" size={20} />
              <span>Голд</span>
              <em>12с</em>
            </div>
          )}
          {val('cooldowns', 'totem', true) && (
            <div className="cdrow is-ready">
              <PixelItem item="totem" size={20} />
              <span>Тотем</span>
              <em>готов</em>
            </div>
          )}
          {val('cooldowns', 'chorus', false) && (
            <div className="cdrow">
              <PixelItem item="apple" size={20} />
              <span>Хорус</span>
              <em>4с</em>
            </div>
          )}
        </div>
      )}

      {/* ── Hot Keys ──────────────────────────────────────────────── */}
      {isOn('hotkeys') && (
        <div className={`hud hud-hotkeys hud--${String(val('hotkeys', 'style', 'Список')).toLowerCase()}`} {...w('hotkeys')}>
          {activeBinds.slice(0, 8).map((m) => (
            <div key={m.id} className="hkrow">
              <span>{m.name}</span>
              <i>{store.mods[m.id]?.key}</i>
            </div>
          ))}
          {!activeBinds.length && <span className="hkrow hkrow--empty">биндов нет</span>}
        </div>
      )}

      {/* ── Saturation ────────────────────────────────────────────── */}
      {isOn('saturation') && (
        <div className="hud hud-sat" style={{ ['--sat' as any]: String(val('saturation', 'color', '#ffd166')) }} {...w('saturation')}>
          <span className="hud-sat__label">SAT</span>
          <div className="hud-sat__bar">
            <i style={{ width: `${Math.min(100, saturation)}%` }} />
          </div>
          <span className="hud-sat__num">{Math.round(saturation / 2)}</span>
        </div>
      )}

      {/* ── Позиции ───────────────────────────────────────────────── */}
      {isOn('coords') && (
        <div className="hud hud-coords" {...w('coords')}>
          {val('coords', 'xyz', true) && (
            <div className="coords__row">
              <span className="coords__label">XYZ</span>
              <span className="coords__val">{coordsText}</span>
            </div>
          )}
          <div className="coords__row">
            <span className="coords__label">Facing</span>
            <span className="coords__val">{facing}</span>
          </div>
          {val('coords', 'biome', true) && (
            <div className="coords__row">
              <span className="coords__label">Biome</span>
              <span className="coords__val">cherry_grove</span>
            </div>
          )}
          {val('coords', 'speed', false) && (
            <div className="coords__row">
              <span className="coords__label">Speed</span>
              <span className="coords__val">{pressed.has('KeyW') ? '5.61' : '0.00'} b/s</span>
            </div>
          )}
          {val('coords', 'fps', true) && (
            <div className="coords__row">
              <span className="coords__label">FPS</span>
              <span className="coords__val">{fps}</span>
            </div>
          )}
        </div>
      )}

      {/* ── Potion Status ─────────────────────────────────────────── */}
      {isOn('potionstatus') && (
        <div className={`hud hud-potions hud--${String(val('potionstatus', 'style', 'Pulse')).toLowerCase()}`} {...w('potionstatus')}>
          {[
            { name: 'Speed II', time: '1:34', color: '#39d0ff', icon: '⚡' },
            { name: 'Strength', time: '0:48', color: '#ff4d6d', icon: '🗡' },
            { name: 'Fire Resistance', time: '2:10', color: '#ff9f45', icon: '🔥' },
            { name: 'Regeneration', time: '0:22', color: '#7cf03c', icon: '✚' },
          ].map((p) => (
            <div key={p.name} className="potion" style={{ ['--potion' as any]: p.color }}>
              {val('potionstatus', 'icons', true) && <span className="potion__icon">{p.icon}</span>}
              <span className="potion__name">{p.name}</span>
              {val('potionstatus', 'timers', true) && <span className="potion__time">{p.time}</span>}
            </div>
          ))}
        </div>
      )}

      {/* ── Target HUD ────────────────────────────────────────────── */}
      {isOn('targethud') && target && (
        <div className={`hud hud-target tgt--${String(val('targethud', 'style', 'Pulse')).toLowerCase()}`} {...w('targethud')}>
          <div className="target__head">
            <span className="target__name">{target.nick}</span>
            {val('targethud', 'dist', true) && <span className="target__dist">{target.dist.toFixed(1)} м</span>}
          </div>
          <div className="target__bar">
            <span style={{ width: `${(target.health / 20) * 100}%` }} />
          </div>
          <div className="target__foot">
            <span>{target.health.toFixed(1)} HP</span>
            {val('targethud', 'armor', true) && (
              <span className="target__armor">
                <PixelItem item="helmet" size={12} />
                <PixelItem item="chest" size={12} />
              </span>
            )}
          </div>
        </div>
      )}

      {/* ── Dynamic Island ────────────────────────────────────────── */}
      {isOn('island') && notes.length > 0 && (
        <div className={`hud hud-island island--${String(val('island', 'pos', 'Сверху')).toLowerCase()}`}>
          {notes.slice(-2).map((n) => (
            <div key={n.id} className={`island ${n.on ? 'is-on' : 'is-off'}`}>
              <span className="island__dot" />
              <span className="island__title">{n.title}</span>
              <span className="island__text">{n.text}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Броня, виталы, хотбар ─────────────────────────────────── */}
      <div className={`hud hud-bottom ${editor ? 'is-editable' : ''}`} {...w('bottom')}>
        {isOn('armorhud') && (
          <div className={`armorhud armorhud--${String(val('armorhud', 'style', 'Классика')).toLowerCase()}`}>
            {[
              { item: 'helmet', dur: 0.92 },
              { item: 'chest', dur: 0.76 },
              { item: 'legs', dur: 0.61 },
              { item: 'boots', dur: 0.88 },
              { item: 'totem', dur: 1 },
            ].map((a) => (
              <div key={a.item} className="armorcell">
                <PixelItem item={a.item} size={26} />
                {val('armorhud', 'dur', true) && <span className="armorcell__num">{Math.round(a.dur * 100)}%</span>}
                <span className="armorcell__dur">
                  <i style={{ width: `${a.dur * 100}%` }} />
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="vitals">
          <div className="hearts">
            {Array.from({ length: 10 }).map((_, i) => (
              <Heart key={i} filled={hp > i * 2} />
            ))}
          </div>
          <div className="hunger">
            {Array.from({ length: 10 }).map((_, i) => (
              <span key={i} className={`food ${hunger > i * 2 ? 'is-full' : ''}`} />
            ))}
          </div>
        </div>

        <div className="hotbar">
          {HOTBAR.map((slot, i) => (
            <div key={i} className={`hotslot ${i === 0 ? 'is-selected' : ''} ${isOn('itemoverlay') && val('itemoverlay', 'glint', true) ? 'has-glint' : ''}`}>
              <PixelItem item={slot.item} size={30} />
              {slot.count > 1 && <span className="hotslot__count">{slot.count}</span>}
              {isOn('itemoverlay') && val('itemoverlay', 'durability', true) && slot.dur < 1 && (
                <span className="hotslot__dur">
                  <i style={{ width: `${slot.dur * 100}%` }} />
                </span>
              )}
            </div>
          ))}
          <div className="xpbar">
            <span style={{ width: `${xp}%` }} />
          </div>
          <div className="xplevel">17</div>
        </div>
      </div>
    </>
  );
}
