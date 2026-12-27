import { useEffect, useRef, useState } from 'react';
import { CATEGORIES, MODULES, type Category, type ModDef } from '../../data/modules';
import type { AppStore } from '../../lib/store';
import { Icon, Select, Slider, Toggle } from '../ui';

type Pos = { x: number; y: number };

const DEFAULT_POS: Record<Category, Pos> = {
  combat: { x: 44, y: 84 },
  movement: { x: 232, y: 84 },
  player: { x: 420, y: 84 },
  render: { x: 44, y: 320 },
  world: { x: 232, y: 320 },
  misc: { x: 420, y: 320 },
};

function GuiSetting({ mod, store }: { mod: ModDef; store: AppStore }) {
  return (
    <div className="cgui__settings">
      {mod.settings?.map((s) => {
        const value = store.mods[mod.id]?.values?.[s.id] ?? s.value;
        if (s.type === 'slider') {
          return (
            <Slider
              key={s.id}
              label={s.label}
              value={Number(value)}
              min={s.min ?? 0}
              max={s.max ?? 10}
              step={s.step ?? 1}
              unit={s.unit}
              compact
              onChange={(v) => store.setModValue(mod.id, s.id, v)}
            />
          );
        }
        if (s.type === 'select') {
          return <Select key={s.id} label={s.label} value={String(value)} options={s.options ?? []} onChange={(v) => store.setModValue(mod.id, s.id, v)} />;
        }
        return (
          <div key={s.id} className="cgui__toggle">
            <span>{s.label}</span>
            <Toggle small on={!!value} onChange={(v) => store.setModValue(mod.id, s.id, v)} />
          </div>
        );
      })}
      <div className="cgui__bindrow">
        <span>Бинд</span>
        <BindField id={mod.id} store={store} />
      </div>
    </div>
  );
}

function BindField({ id, store }: { id: string; store: AppStore }) {
  const [capture, setCapture] = useState(false);
  const key = store.mods[id]?.key ?? null;
  useEffect(() => {
    if (!capture) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      store.setModKey(id, e.key === 'Escape' ? null : e.key.length === 1 ? e.key.toUpperCase() : e.key);
      setCapture(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [capture, id, store]);
  return (
    <button type="button" className={`cgui__bind ${capture ? 'is-capturing' : ''}`} onClick={() => setCapture(true)}>
      {capture ? 'нажмите…' : key ?? 'нет'}
    </button>
  );
}

function Window({
  cat,
  store,
  pos,
  setPos,
  z,
  focus,
}: {
  cat: (typeof CATEGORIES)[number];
  store: AppStore;
  pos: Pos;
  setPos: (p: Pos) => void;
  z: number;
  focus: () => void;
}) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const dragRef = useRef<{ dx: number; dy: number } | null>(null);
  const items = MODULES.filter((m) => m.cat === cat.id);
  const onCount = items.filter((m) => store.mods[m.id]?.on).length;

  useEffect(() => {
    const move = (e: PointerEvent) => {
      if (!dragRef.current) return;
      setPos({
        x: Math.max(4, Math.min(window.innerWidth - 180, e.clientX - dragRef.current.dx)),
        y: Math.max(4, Math.min(window.innerHeight - 60, e.clientY - dragRef.current.dy)),
      });
    };
    const up = () => (dragRef.current = null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [setPos]);

  return (
    <div className={`cgui__win ${collapsed ? 'is-collapsed' : ''}`} style={{ left: pos.x, top: pos.y, zIndex: z, ['--cat-color' as any]: cat.color }} onPointerDown={focus}>
      <div
        className="cgui__header"
        onPointerDown={(e) => {
          dragRef.current = { dx: e.clientX - pos.x, dy: e.clientY - pos.y };
        }}
      >
        <span className="cgui__cat">{cat.name}</span>
        <span className="cgui__count">
          {onCount}/{items.length}
        </span>
        <button type="button" className="cgui__collapse" onClick={() => setCollapsed((v) => !v)} aria-label="Свернуть">
          <Icon name="chevron" size={13} className={collapsed ? '' : 'rot90'} />
        </button>
      </div>
      {!collapsed && (
        <div className="cgui__body">
          {items.map((mod) => {
            const st = store.mods[mod.id];
            const open = expanded === mod.id;
            return (
              <div key={mod.id} className={`cgui__mod ${st?.on ? 'is-on' : ''} ${open ? 'is-open' : ''}`}>
                <button
                  type="button"
                  className="cgui__row"
                  onClick={() => store.toggleMod(mod.id)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setExpanded(open ? null : mod.id);
                  }}
                >
                  <span className="cgui__check">{st?.on && <Icon name="check" size={10} stroke={3} />}</span>
                  <span className="cgui__name">{mod.name}</span>
                  {mod.settings?.length ? (
                    <span
                      role="button"
                      tabIndex={-1}
                      className="cgui__more"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExpanded(open ? null : mod.id);
                      }}
                    >
                      {open ? '−' : '+'}
                    </span>
                  ) : (
                    <span className="cgui__more is-empty">·</span>
                  )}
                  {st?.key && <span className="cgui__key">{st.key}</span>}
                </button>
                {open && <GuiSetting mod={mod} store={store} />}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ClickGUI({ store, onClose }: { store: AppStore; onClose: () => void }) {
  const [pos, setPos] = useState<Record<string, Pos>>(() => {
    try {
      const raw = localStorage.getItem('obsidian.gui.pos');
      if (raw) return { ...DEFAULT_POS, ...JSON.parse(raw) };
    } catch {
      /* ignore */
    }
    return DEFAULT_POS;
  });
  const [zOrder, setZOrder] = useState<string[]>([...CATEGORIES.map((c) => c.id)]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    localStorage.setItem('obsidian.gui.pos', JSON.stringify(pos));
  }, [pos]);

  const focus = (id: string) => setZOrder((prev) => [...prev.filter((x) => x !== id), id]);

  const matches = search
    ? MODULES.filter((m) => m.name.toLowerCase().includes(search.toLowerCase())).map((m) => m.id)
    : null;

  return (
    <div className="cgui">
      <div className="cgui__backdrop" onClick={onClose} />
      <div className="cgui__top">
        <span className="cgui__brand">
          <Icon name="cube" size={14} /> OBSIDIAN <em>CLICKGUI</em>
        </span>
        <label className="cgui__search">
          <Icon name="search" size={13} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск модуля" />
        </label>
        <span className="cgui__hintline">
          ЛКМ — вкл/выкл · ПКМ — настройки · <kbd>RShift</kbd> закрыть
        </span>
      </div>

      {matches ? (
        <div className="cgui__results" style={{ ['--cat-color' as any]: 'var(--accent)' }}>
          <div className="cgui__header">
            <span className="cgui__cat">Результаты</span>
            <span className="cgui__count">{matches.length}</span>
          </div>
          <div className="cgui__body">
            {matches.map((id) => {
              const mod = MODULES.find((m) => m.id === id)!;
              const on = store.mods[id]?.on;
              return (
                <div key={id} className={`cgui__mod ${on ? 'is-on' : ''}`}>
                  <button type="button" className="cgui__row" onClick={() => store.toggleMod(id)}>
                    <span className="cgui__check">{on && <Icon name="check" size={10} stroke={3} />}</span>
                    <span className="cgui__name">{mod.name}</span>
                    <span className="cgui__key">{CATEGORIES.find((c) => c.id === mod.cat)?.ru}</span>
                  </button>
                </div>
              );
            })}
            {!matches.length && <div className="cgui__empty">Ничего не найдено</div>}
          </div>
        </div>
      ) : (
        CATEGORIES.map((cat) => (
          <Window
            key={cat.id}
            cat={cat}
            store={store}
            pos={pos[cat.id] ?? DEFAULT_POS[cat.id]}
            setPos={(p) => setPos((prev) => ({ ...prev, [cat.id]: p }))}
            z={10 + zOrder.indexOf(cat.id)}
            focus={() => focus(cat.id)}
          />
        ))
      )}
    </div>
  );
}
