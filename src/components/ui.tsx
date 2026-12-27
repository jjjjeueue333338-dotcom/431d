import React, { useEffect, useRef, useState } from 'react';

/* ── Иконки ─────────────────────────────────────────────────────────────── */
const PATHS: Record<string, string> = {
  play: 'M8 5.5v13l11-6.5z',
  pause: 'M7 5h3.5v14H7zM13.5 5H17v14h-3.5z',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M7 14.5v5',
  terminal: 'M4 5h16v14H4zM7.5 10l2.5 2-2.5 2M12.5 14h4',
  back: 'M14 6l-6 6 6 6',
  cube: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 3v18M4 7.5l8 4.5 8-4.5',
  chevron: 'M9 6l6 6-6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16.5 16.5L21 21',
  close: 'M6 6l12 12M18 6L6 18',
  minimize: 'M5 12h14',
  maximize: 'M5 5h14v14H5z',
  folder: 'M3 6h6l2 2h10v11H3z',
  cup: 'M5 8h11v6a5 5 0 01-5 5H10a5 5 0 01-5-5zM16 9h2.5a2.5 2.5 0 010 5H16',
  bolt: 'M13 3L5 14h5l-1 7 8-11h-5z',
  eye: 'M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  users: 'M8 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16 4.5a3.5 3.5 0 010 7M17 15c2.6.3 4.5 2.3 4.5 5',
  keyboard: 'M3 6h18v12H3zM6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M8 14h8',
  refresh: 'M20 12a8 8 0 11-2.4-5.7M20 4v5h-5',
  plus: 'M12 5v14M5 12h14',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  shield: 'M12 3l8 3v6c0 5-3.5 7.5-8 9-4.5-1.5-8-4-8-9V6z',
  clock: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4.5l3 2',
  download: 'M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14',
  settings: 'M12 9a3 3 0 100 6 3 3 0 000-6M19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-1.8-.3 1.6 1.6 0 00-1 1.5V21a2 2 0 11-4 0v-.1A1.6 1.6 0 008 19.4a1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.6 1.6 0 003.7 15a1.6 1.6 0 00-1.5-1H2a2 2 0 110-4h.1A1.6 1.6 0 003.7 9a1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1A1.6 1.6 0 008.2 4.7h.1A1.6 1.6 0 009.3 3.2V3a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8v.1a1.6 1.6 0 001.5 1H21a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z',
  sparkles: 'M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18 16l.9 2.3 2.3.9-2.3.9L18 22l-.9-2.3-2.3-.9 2.3-.9z',
  info: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 11v5M12 8h.01',
  heart: 'M12 20s-7-4.4-7-9a4 4 0 017-2.6A4 4 0 0119 11c0 4.6-7 9-7 9z',
};

export function Icon({ name, size = 18, className = '', stroke = 1.7 }: { name: keyof typeof PATHS | string; size?: number; className?: string; stroke?: number }) {
  const d = PATHS[name] ?? PATHS.info;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`icon ${className}`} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/* ── Переключатель ──────────────────────────────────────────────────────── */
export function Toggle({ on, onChange, small = false, label }: { on: boolean; onChange: (v: boolean) => void; small?: boolean; label?: string }) {
  return (
    <button type="button" className={`toggle ${on ? 'is-on' : ''} ${small ? 'toggle--sm' : ''}`} onClick={() => onChange(!on)} aria-pressed={on} aria-label={label}>
      <span className="toggle__knob" />
    </button>
  );
}

/* ── Слайдер ────────────────────────────────────────────────────────────── */
export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  unit = '',
  label,
  compact = false,
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  unit?: string;
  label?: string;
  compact?: boolean;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  const decimals = step < 1 ? String(step).split('.')[1]?.length ?? 1 : 0;
  return (
    <label className={`slider ${compact ? 'slider--compact' : ''}`}>
      {label && (
        <span className="slider__head">
          <span className="slider__label">{label}</span>
          <span className="slider__value">
            {value.toFixed(decimals)}
            {unit}
          </span>
        </span>
      )}
      <span className="slider__track-wrap">
        <span className="slider__track" />
        <span className="slider__fill" style={{ width: `${pct}%` }} />
        <span className="slider__knob" style={{ left: `${pct}%` }} />
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
      </span>
    </label>
  );
}

/* ── Селект ─────────────────────────────────────────────────────────────── */
export function Select({ value, options, onChange, label }: { value: string; options: string[]; onChange: (v: string) => void; label?: string }) {
  return (
    <label className="select">
      {label && <span className="select__label">{label}</span>}
      <span className="select__box">
        <select value={value} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <Icon name="chevron" size={14} />
      </span>
    </label>
  );
}

/* ── Кнопки ─────────────────────────────────────────────────────────────── */
export function Btn({
  children,
  onClick,
  variant = 'ghost',
  icon,
  size = 'md',
  disabled,
  title,
}: {
  children?: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'ghost' | 'soft' | 'danger';
  icon?: string;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  title?: string;
}) {
  return (
    <button type="button" className={`btn btn--${variant} btn--${size}`} onClick={onClick} disabled={disabled} title={title}>
      {icon && <Icon name={icon} size={size === 'lg' ? 20 : 16} />}
      {children && <span>{children}</span>}
    </button>
  );
}

/* ── Поля ввода ─────────────────────────────────────────────────────────── */
export function TextField({ value, onChange, placeholder, mono = false, wide = true }: { value: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; wide?: boolean }) {
  return (
    <input
      className={`textfield ${mono ? 'textfield--mono' : ''} ${wide ? '' : 'textfield--narrow'}`}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
      spellCheck={false}
    />
  );
}

export function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="row">
      <div className="row__text">
        <div className="row__label">{label}</div>
        {hint && <div className="row__hint">{hint}</div>}
      </div>
      <div className="row__control">{children}</div>
    </div>
  );
}

export function Card({ children, className = '', title, icon, extra }: { children: React.ReactNode; className?: string; title?: string; icon?: string; extra?: React.ReactNode }) {
  return (
    <section className={`card ${className}`}>
      {(title || extra) && (
        <header className="card__head">
          <div className="card__title">
            {icon && <Icon name={icon} size={16} />}
            {title}
          </div>
          {extra}
        </header>
      )}
      {children}
    </section>
  );
}

/* ── Пиксельная голова скина ────────────────────────────────────────────── */
const SKIN_PALETTES = [
  { hair: '#3b2a1e', skin: '#c8a07a', eye: '#2a5c86', shirt: '#3aa7d8' },
  { hair: '#1f1f24', skin: '#e3b492', eye: '#2c6e49', shirt: '#9b59b6' },
  { hair: '#5a3a1a', skin: '#f0c9a0', eye: '#7b3f00', shirt: '#e67e22' },
  { hair: '#2d2d34', skin: '#b98a63', eye: '#1f4e79', shirt: '#2ecc71' },
  { hair: '#6b4a2b', skin: '#d9a97f', eye: '#8e44ad', shirt: '#e74c3c' },
];

export function SkinHead({ nick, size = 44, model = 'steve' }: { nick: string; size?: number; model?: 'steve' | 'alex' }) {
  let h = 0;
  for (let i = 0; i < nick.length; i++) h = (h * 31 + nick.charCodeAt(i)) | 0;
  const p = SKIN_PALETTES[Math.abs(h) % SKIN_PALETTES.length];
  const hairRows = model === 'alex' ? 2 : 3;
  return (
    <div className="skinhead" style={{ width: size, height: size }}>
      <svg viewBox="0 0 8 8" width={size} height={size} shapeRendering="crispEdges">
        <rect width="8" height="8" fill={p.skin} />
        {Array.from({ length: hairRows }).map((_, y) => (
          <rect key={y} x="0" y={y} width="8" height="1" fill={p.hair} />
        ))}
        {model === 'alex' && <rect x="0" y="2" width="1" height="4" fill={p.hair} />}
        {model === 'steve' && <rect x="7" y="2" width="1" height="3" fill={p.hair} />}
        <rect x="1.5" y="4" width="1.5" height="1" fill="#fff" />
        <rect x="5" y="4" width="1.5" height="1" fill="#fff" />
        <rect x="2" y="4" width="1" height="1" fill={p.eye} />
        <rect x="5.5" y="4" width="1" height="1" fill={p.eye} />
        <rect x="3" y="6" width="2" height="1" fill="rgba(90,50,30,.45)" />
      </svg>
    </div>
  );
}

/* ── Пиксельные предметы для хотбара ────────────────────────────────────── */
const ITEM_MAP: Record<string, { colors: string[]; grid: string[] }> = {
  sword: {
    colors: ['#8ee8ff', '#4fc3e8', '#c9f7ff', '#8a5a2b', '#c9a227'],
    grid: ['.......1.', '......121', '.....121.', '....121..', '...121...', '3.121....', '.3121....', '.332.....', '..3......'],
  },
  pickaxe: {
    colors: ['#8ee8ff', '#4fc3e8', '#c9f7ff', '#8a5a2b'],
    grid: ['..1111...', '.122221..', '1.1222.1.', '...33....', '..33.....', '.33......', '33.......', '3........', '.........'],
  },
  apple: {
    colors: ['#e63946', '#ff6b6b', '#6a994e', '#3d2b1f'],
    grid: ['....3....', '...3.....', '..11111..', '.1121111.', '.1211111.', '.1111111.', '.1111111.', '..11111..', '...111...'],
  },
  gapple: {
    colors: ['#ffd24a', '#fff0a8', '#6a994e', '#3d2b1f'],
    grid: ['....3....', '...3.....', '..11111..', '.1121111.', '.1211111.', '.1111111.', '.1111111.', '..11111..', '...111...'],
  },
  block: {
    colors: ['#5fa83a', '#7dc24b', '#8b5a2b', '#6d4520'],
    grid: ['11111111', '11111111', '22333322', '33333333', '33333333', '33333333', '33333333', '22222222', '.........'],
  },
  bread: {
    colors: ['#c98b3a', '#e8b162', '#8a5a2b'],
    grid: ['...111...', '..11111..', '.1122111.', '.1222211.', '.1111111.', '..11111..', '...333...', '.........', '.........'],
  },
  pearl: {
    colors: ['#8fd6c9', '#c9f2ea', '#3f7d72'],
    grid: ['..11111..', '.1122211.', '112222211', '122222221', '122222221', '122222221', '112222211', '.1122211.', '..13331..'],
  },
  helmet: {
    colors: ['#b9f2ff', '#5ad2e8', '#2f8f9e'],
    grid: ['.........', '.1111111.', '.1222221.', '.1222221.', '.1222221.', '.1.....1.', '.........', '.........', '.........'],
  },
  chest: {
    colors: ['#b9f2ff', '#5ad2e8', '#2f8f9e'],
    grid: ['.........', '.11...11.', '.1222221.', '.1222221.', '.1222221.', '.1222221.', '.12...21.', '.11...11.', '.........'],
  },
  legs: {
    colors: ['#b9f2ff', '#5ad2e8', '#2f8f9e'],
    grid: ['.........', '.1111111.', '.1222221.', '.12...21.', '.12...21.', '.12...21.', '.12...21.', '.12...21.', '.........'],
  },
  boots: {
    colors: ['#b9f2ff', '#5ad2e8', '#2f8f9e'],
    grid: ['.........', '.........', '.........', '.........', '.11...11.', '.12...21.', '.1222221.', '.1111111.', '.........'],
  },
  totem: {
    colors: ['#ffd24a', '#e8a020', '#7a4f10'],
    grid: ['....1....', '...121...', '..12221..', '.1222221.', '.1222221.', '..12221..', '...121...', '....1....', '.........'],
  },
};

export function PixelItem({ item, size = 32 }: { item: keyof typeof ITEM_MAP | string; size?: number }) {
  const def = ITEM_MAP[item] ?? ITEM_MAP.block;
  return (
    <svg viewBox="0 0 9 9" width={size} height={size} shapeRendering="crispEdges" className="pixelitem">
      {def.grid.map((row, y) =>
        row.split('').map((ch, x) => {
          const idx = parseInt(ch, 10);
          if (!ch || ch === '.' || Number.isNaN(idx)) return null;
          return <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={def.colors[idx - 1] ?? '#fff'} />;
        }),
      )}
    </svg>
  );
}

/* ── Блочный персонаж для игровой сцены ─────────────────────────────────── */
export function PlayerSprite({ nick, width = 74, health = 1, model = 'steve' }: { nick: string; width?: number; health?: number; model?: 'steve' | 'alex' }) {
  let h = 0;
  for (let i = 0; i < nick.length; i++) h = (h * 17 + nick.charCodeAt(i)) | 0;
  const p = SKIN_PALETTES[Math.abs(h) % SKIN_PALETTES.length];
  const pants = ['#2f3b52', '#3a2f4a', '#22303a', '#2b2b33'][Math.abs(h) % 4];
  return (
    <svg viewBox="0 0 32 64" width={width} height={(width / 32) * 64} shapeRendering="crispEdges" className="playersprite">
      {/* ноги */}
      <rect x="9" y="44" width="6" height="18" fill={pants} />
      <rect x="17" y="44" width="6" height="18" fill={pants} />
      <rect x="9" y="60" width="6" height="3" fill="#20242c" />
      <rect x="17" y="60" width="6" height="3" fill="#20242c" />
      {/* тело */}
      <rect x="8" y="24" width="16" height="21" fill={p.shirt} />
      <rect x="8" y="24" width="16" height="6" fill="rgba(255,255,255,.08)" />
      {/* руки */}
      <rect x="4" y="24" width="4" height="18" fill={p.skin} />
      <rect x="24" y="24" width="4" height="18" fill={p.skin} />
      <rect x="4" y="24" width="4" height="5" fill={p.shirt} />
      <rect x="24" y="24" width="4" height="5" fill={p.shirt} />
      {/* голова */}
      <rect x="8" y="2" width="16" height="21" fill={p.skin} />
      <rect x="8" y="2" width="16" height={model === 'alex' ? 5 : 7} fill={p.hair} />
      <rect x="8" y="7" width="3" height="6" fill={p.hair} />
      <rect x="21" y="7" width="3" height="6" fill={p.hair} />
      <rect x="12" y="13" width="3" height="3" fill="#fff" />
      <rect x="18" y="13" width="3" height="3" fill="#fff" />
      <rect x="13" y="13" width="2" height="3" fill={p.eye} />
      <rect x="19" y="13" width="2" height="3" fill={p.eye} />
      <rect x="14" y="18" width="5" height="1.5" fill="rgba(80,45,25,.5)" />
      {/* хп-полоска над головой */}
      <rect x="2" y="0" width="28" height="1.2" fill="rgba(0,0,0,.55)" />
      <rect x="2" y="0" width={28 * Math.max(0, Math.min(1, health))} height="1.2" fill={health > 0.5 ? '#7cf03c' : health > 0.25 ? '#ffb020' : '#ff4d6d'} />
    </svg>
  );
}

/* ── Модальное подтверждение ────────────────────────────────────────────── */
export function useClickOutside<T extends HTMLElement>(onOut: () => void) {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOut();
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [onOut]);
  return ref;
}

export function useLocalToggle(initial = false) {
  const [v, setV] = useState(initial);
  return [v, setV] as const;
}
