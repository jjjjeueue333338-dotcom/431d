import { CATEGORIES, MODULES } from '../../data/modules';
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

const HOTBAR = [
  { item: 'sword', count: 1 },
  { item: 'pickaxe', count: 1 },
  { item: 'block', count: 64 },
  { item: 'apple', count: 12 },
  { item: 'gapple', count: 3 },
  { item: 'bread', count: 24 },
  { item: 'pearl', count: 16 },
  { item: 'block', count: 64 },
  { item: 'pickaxe', count: 1 },
];

const KEYS_LAYOUT = [
  ['KeyW'],
  ['KeyA', 'KeyS', 'KeyD'],
];

function on(store: AppStore, id: string) {
  return !!store.mods[id]?.on;
}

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
  xp,
  coords,
  facing,
}: {
  store: AppStore;
  fps: number;
  ping: number;
  pressed: Set<string>;
  enemies: Enemy[];
  hp: number;
  hunger: number;
  xp: number;
  coords: { x: number; y: number; z: number };
  facing: string;
}) {
  const enabled = Object.entries(store.mods)
    .filter(([, m]) => m.on)
    .map(([id]) => id)
    .filter((id) => !['watermark', 'arraylist', 'keystrokes', 'coordinates', 'armorhud', 'potionhud', 'hud'].includes(id));
  const catColor = (id: string) => CATEGORIES.find((c) => c.id === MODULES.find((m) => m.id === id)?.cat)?.color ?? 'var(--accent)';
  const target = enemies[0];

  return (
    <>
      {/* ── Watermark ─────────────────────────────────────────────── */}
      {on(store, 'watermark') && (
        <div className="hud hud-watermark">
          <span className="hud-watermark__logo">
            <Icon name="cube" size={14} />
            OBSIDIAN
          </span>
          <span className="hud-watermark__ver">1.0.0</span>
          <span className="hud-watermark__sep" />
          <span className="stat">
            <em>FPS</em>
            {fps}
          </span>
          <span className="stat">
            <em>PING</em>
            {ping}ms
          </span>
          <span className="stat">
            <em>TPS</em>
            20.0
          </span>
        </div>
      )}

      {/* ── ArrayList ─────────────────────────────────────────────── */}
      {on(store, 'arraylist') && (
        <div className="hud hud-arraylist">
          {enabled
            .slice()
            .sort((a, b) => (MODULES.find((m) => m.id === a)?.name.length ?? 0) - (MODULES.find((m) => m.id === b)?.name.length ?? 0))
            .map((id) => {
              const mod = MODULES.find((m) => m.id === id);
              if (!mod) return null;
              return (
                <div key={id} className="arrayitem" style={{ ['--cat-color' as any]: catColor(id) }}>
                  <span className="arrayitem__bar" />
                  <span>{mod.name}</span>
                </div>
              );
            })}
        </div>
      )}

      {/* ── Keystrokes ────────────────────────────────────────────── */}
      {on(store, 'keystrokes') && (
        <div className="hud hud-keys">
          {KEYS_LAYOUT.map((row, i) => (
            <div className="keysrow" key={i}>
              {row.map((code) => (
                <div key={code} className={`key ${pressed.has(code) ? 'is-down' : ''}`}>
                  {code.replace('Key', '')}
                </div>
              ))}
            </div>
          ))}
          <div className="keysrow">
            <div className={`key key--wide ${pressed.has('Space') ? 'is-down' : ''}`}>SPACE</div>
          </div>
          <div className="keysrow">
            <div className={`key key--mouse ${pressed.has('LMB') ? 'is-down' : ''}`}>LMB</div>
            <div className={`key key--mouse ${pressed.has('RMB') ? 'is-down' : ''}`}>RMB</div>
          </div>
        </div>
      )}

      {/* ── Chat ──────────────────────────────────────────────────── */}
      <div className="hud hud-chat">
        <div className="chatline">
          <span className="chatline__name" style={{ color: '#7cf03c' }}>
            Obsidian
          </span>
          <span>Клиент загружен · {Object.values(store.mods).filter((m) => m.on).length} модулей</span>
        </div>
        <div className="chatline">
          <span className="chatline__name" style={{ color: '#ffd166' }}>
            Server
          </span>
          <span>Добро пожаловать на сервер, {store.profile.nick}!</span>
        </div>
      </div>

      {/* ── TargetHUD ─────────────────────────────────────────────── */}
      {(on(store, 'killaura') || on(store, 'autopvp')) && target && (
        <div className="hud hud-target">
          <div className="target__head">
            <span className="target__name">{target.nick}</span>
            <span className="target__dist">{target.dist.toFixed(1)} м</span>
          </div>
          <div className="target__bar">
            <span style={{ width: `${(target.health / 20) * 100}%` }} />
          </div>
          <div className="target__foot">
            <span>{((target.health / 20) * 100).toFixed(0)}% HP</span>
            <span className="target__aura">KillAura</span>
          </div>
        </div>
      )}

      {/* ── PotionHUD ─────────────────────────────────────────────── */}
      {on(store, 'potionhud') && (
        <div className="hud hud-potions">
          {[
            { name: 'Speed II', time: '1:34', color: '#39d0ff' },
            { name: 'Strength', time: '0:48', color: '#ff4d6d' },
            { name: 'Fire Resistance', time: '2:10', color: '#ff9f45' },
            { name: 'Regeneration', time: '0:22', color: '#7cf03c' },
          ].map((p) => (
            <div key={p.name} className="potion" style={{ ['--potion' as any]: p.color }}>
              <span className="potion__dot" />
              <span className="potion__name">{p.name}</span>
              <span className="potion__time">{p.time}</span>
            </div>
          ))}
        </div>
      )}

      {/* ── Coordinates ───────────────────────────────────────────── */}
      {on(store, 'coordinates') && (
        <div className="hud hud-coords">
          <div className="coords__row">
            <span className="coords__label">XYZ</span>
            <span className="coords__val">
              {coords.x} / {coords.y} / {coords.z}
            </span>
          </div>
          <div className="coords__row">
            <span className="coords__label">Facing</span>
            <span className="coords__val">{facing}</span>
          </div>
          <div className="coords__row">
            <span className="coords__label">Biome</span>
            <span className="coords__val">cherry_grove</span>
          </div>
          <div className="coords__row">
            <span className="coords__label">Speed</span>
            <span className="coords__val">{((pressed.has('KeyW') ? 5.6 : 0) + Math.random() * 0.2).toFixed(2)} b/s</span>
          </div>
        </div>
      )}

      {/* ── Нижняя часть: броня, здоровье, хотбар ──────────────────── */}
      <div className="hud hud-bottom">
        {on(store, 'armorhud') && (
          <div className="armorhud">
            {[
              { item: 'helmet', dur: 0.92 },
              { item: 'chest', dur: 0.76 },
              { item: 'legs', dur: 0.61 },
              { item: 'boots', dur: 0.88 },
              { item: 'totem', dur: 1 },
            ].map((a) => (
              <div key={a.item} className="armorcell">
                <PixelItem item={a.item} size={26} />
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
            <div key={i} className={`hotslot ${i === 0 ? 'is-selected' : ''}`}>
              <PixelItem item={slot.item} size={30} />
              {slot.count > 1 && <span className="hotslot__count">{slot.count}</span>}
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
