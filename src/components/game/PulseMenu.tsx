import { useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES, MODULES, type Category, type ModDef, type ModSetting } from '../../data/modules';
import type { AppStore } from '../../lib/store';
import { Icon, SkinHead } from '../ui';

const PALETTE = ['#a78bfa', '#8b5cf6', '#39d0ff', '#7cf03c', '#ffd166', '#ff9f45', '#ff4d6d', '#ff5ec4', '#ffffff', '#9aa0b5'];

/* ── Переключатель в стиле Pulse ─────────────────────────────────────── */
function Switch({ on, onChange, small = false }: { on: boolean; onChange: (v: boolean) => void; small?: boolean }) {
  return (
    <button type="button" className={`pswitch ${on ? 'is-on' : ''} ${small ? 'pswitch--sm' : ''}`} onClick={() => onChange(!on)} aria-pressed={on}>
      <span className="pswitch__dot" />
    </button>
  );
}

/* ── Слайдер ─────────────────────────────────────────────────────────── */
function RowSlider({ setting, onChange }: { setting: ModSetting; onChange: (v: number) => void }) {
  const value = Number(setting.value);
  const min = setting.min ?? 0;
  const max = setting.max ?? 100;
  const step = setting.step ?? 1;
  const pct = ((value - min) / (max - min)) * 100;
  const decimals = step < 1 ? String(step).split('.')[1]?.length ?? 1 : 0;
  return (
    <div className="pset">
      <div className="pset__head">
        <span className="pset__label">{setting.label}</span>
        <span className="pset__value">
          {value.toFixed(decimals)}
          {setting.unit}
        </span>
      </div>
      <div className="pset__slider">
        <span className="pset__track" />
        <span className="pset__fill" style={{ width: `${pct}%` }} />
        <span className="pset__thumb" style={{ left: `${pct}%` }} />
        <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
      </div>
    </div>
  );
}

/* ── Сегменты вместо селекта ─────────────────────────────────────────── */
function RowSelect({ setting, onChange }: { setting: ModSetting; onChange: (v: string) => void }) {
  const options = setting.options ?? [];
  return (
    <div className="pset pset--stack">
      <span className="pset__label">{setting.label}</span>
      <div className="pseg">
        {options.map((o) => (
          <button key={o} type="button" className={`pseg__item ${setting.value === o ? 'is-active' : ''}`} onClick={() => onChange(o)}>
            {o}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Цвет ────────────────────────────────────────────────────────────── */
function RowColor({ setting, onChange }: { setting: ModSetting; onChange: (v: string) => void }) {
  const value = String(setting.value);
  return (
    <div className="pset pset--stack">
      <div className="pset__head">
        <span className="pset__label">{setting.label}</span>
        <span className="pset__value pset__value--hex">{value.toUpperCase()}</span>
      </div>
      <div className="pcolors">
        {PALETTE.map((c) => (
          <button key={c} type="button" className={`pcolors__dot ${value.toLowerCase() === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => onChange(c)} aria-label={c} />
        ))}
        <label className="pcolors__custom" title="Свой цвет">
          <input type="color" value={value} onChange={(e) => onChange(e.target.value)} />
          <Icon name="plus" size={12} />
        </label>
      </div>
    </div>
  );
}

function SettingRow({ mod, setting, store }: { mod: ModDef; setting: ModSetting; store: AppStore }) {
  const value = store.mods[mod.id]?.values?.[setting.id] ?? setting.value;
  const set = (v: any) => store.setModValue(mod.id, setting.id, v);
  if (setting.type === 'slider') return <RowSlider setting={{ ...setting, value }} onChange={set} />;
  if (setting.type === 'select') return <RowSelect setting={{ ...setting, value }} onChange={set} />;
  if (setting.type === 'color') return <RowColor setting={{ ...setting, value }} onChange={set} />;
  return (
    <div className="pset pset--row">
      <span className="pset__label">{setting.label}</span>
      <Switch small on={!!value} onChange={set} />
    </div>
  );
}

/* ── Бинд ────────────────────────────────────────────────────────────── */
function BindRow({ mod, store }: { mod: ModDef; store: AppStore }) {
  const [capture, setCapture] = useState(false);
  const key = store.mods[mod.id]?.key ?? null;
  useEffect(() => {
    if (!capture) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      store.setModKey(mod.id, e.key === 'Escape' ? null : e.key.length === 1 ? e.key.toUpperCase() : e.key);
      setCapture(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [capture, mod.id, store]);
  return (
    <div className="pset pset--row">
      <span className="pset__label">Клавиша</span>
      <button type="button" className={`pbind ${capture ? 'is-capturing' : ''}`} onClick={() => setCapture(true)}>
        {capture ? 'нажмите…' : key ?? 'не задана'}
      </button>
    </div>
  );
}

/* ── Живое превью функции ────────────────────────────────────────────── */
function Preview({ mod, store }: { mod: ModDef; store: AppStore }) {
  const v = (key: string, fallback: any) => store.mods[mod.id]?.values?.[key] ?? fallback;
  const id = mod.id;

  if (id === 'crosshair') {
    const style = String(v('style', 'Крест')).toLowerCase();
    return (
      <div className="pprev">
        <div className="pprev__scene pprev__scene--cross">
          <span
            className={`pprev__ch ch-${style}`}
            style={{ ['--ch' as any]: String(v('color', '#fff')), ['--ch-size' as any]: '26', ['--ch-gap' as any]: '4' }}
          >
            <span />
            <span />
            <i />
          </span>
        </div>
        <span className="pprev__cap">Превью прицела</span>
      </div>
    );
  }

  if (id === 'timechanger' || id === 'worldcustomizer') {
    const time = String(v('time', 'Закат'));
    const sky =
      time === 'День'
        ? 'linear-gradient(180deg, #7ec8ff, #d9f0ff)'
        : time === 'Утро'
          ? 'linear-gradient(180deg, #ffd9a0, #a9d8ff)'
          : time === 'Ночь'
            ? 'linear-gradient(180deg, #131038, #2a1a4a)'
            : 'linear-gradient(180deg, #ff9a5a, #6a3f8f)';
    return (
      <div className="pprev">
        <div className="pprev__scene" style={{ background: sky }}>
          <span className="pprev__sun" style={{ top: time === 'Ночь' ? '18%' : '38%', background: time === 'Ночь' ? '#e8ecff' : '#fff2c4' }} />
          <span className="pprev__ground" />
        </div>
        <span className="pprev__cap">{time}</span>
      </div>
    );
  }

  if (id === 'fullbright') {
    return (
      <div className="pprev">
        <div className="pprev__scene pprev__scene--split">
          <span className="pprev__dark" />
          <span className="pprev__light" />
        </div>
        <span className="pprev__cap">Яркость {String(v('gamma', 8))}</span>
      </div>
    );
  }

  if (id === 'hitbox' || id === 'targetesp' || id === 'nametags') {
    const color = String(v('color', '#a78bfa'));
    return (
      <div className="pprev">
        <div className="pprev__scene pprev__scene--entity">
          <span className="pprev__figure" />
          <span className={`pprev__box ${id === 'hitbox' ? 'is-hitbox' : 'is-esp'}`} style={{ ['--pc' as any]: color }} />
        </div>
        <span className="pprev__cap">{id === 'hitbox' ? 'Хитбокс цели' : 'Подсветка цели'}</span>
      </div>
    );
  }

  if (id === 'particles' || id === 'damagenumbers' || id === 'hitbubble' || id === 'hitcolor') {
    const color = String(v('color', v('normal', '#a78bfa')));
    return (
      <div className="pprev">
        <div className="pprev__scene pprev__scene--hit">
          <span className="pprev__figure" />
          <span className="pprev__burst" style={{ ['--pc' as any]: color }}>
            {Array.from({ length: 9 }).map((_, i) => (
              <i key={i} style={{ ['--a' as any]: `${i * 40}deg` }} />
            ))}
          </span>
          {id !== 'hitcolor' && <span className="pprev__dmg" style={{ ['--pc' as any]: color }}>4.5</span>}
        </div>
        <span className="pprev__cap">Эффект удара</span>
      </div>
    );
  }

  if (['chinahat', 'nimbus', 'trails', 'wings', 'cloak', 'pet', 'backpack'].includes(id)) {
    const color = String(v('color', '#ff5ec4'));
    return (
      <div className="pprev">
        <div className="pprev__scene pprev__scene--cos">
          <span className="pprev__figure" />
          <span
            className={`pprev__cos pprev__cos--${id}`}
            style={{ ['--pc' as any]: color, ['--size' as any]: String(v('size', 1)) }}
          />
        </div>
        <span className="pprev__cap">Превью косметики</span>
      </div>
    );
  }

  if (id === 'aspect') {
    return (
      <div className="pprev">
        <div className="pprev__scene pprev__scene--aspect">
          <span className="pprev__frame" />
          <span className="pprev__frame pprev__frame--inner" />
        </div>
        <span className="pprev__cap">{String(v('mode', '4:3'))}</span>
      </div>
    );
  }

  return null;
}

/* ── Меню ────────────────────────────────────────────────────────────── */
export function PulseMenu({
  store,
  onClose,
  hudEditor,
  toggleHudEditor,
}: {
  store: AppStore;
  onClose: () => void;
  hudEditor: boolean;
  toggleHudEditor: () => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<Category>('visuals');
  const [selected, setSelected] = useState('crosshair');
  const [query, setQuery] = useState('');

  const val = (id: string, key: string, fallback: any) => store.mods[id]?.values?.[key] ?? fallback;

  const menuStyle = String(val('menustyle', 'style', 'Glass'));
  const menuRadius = Number(val('menustyle', 'radius', 14));
  const menuScale = Number(val('menustyle', 'scale', 1));
  const accent = String(val('menuaccent', 'color', '#a78bfa'));
  const glow = !!val('menuaccent', 'glow', true);
  const fontFamily = String(val('font', 'family', 'Onest'));
  const fontSize = Number(val('font', 'size', 13));
  const animSpeed = Number(val('menuanim', 'speed', 1));
  const showSnow = !!val('menuanim', 'snow', true);
  const blur = !!val('menuanim', 'blur', true);

  useEffect(() => {
    document.documentElement.style.setProperty('--accent', accent);
  }, [accent]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) return MODULES.filter((m) => m.name.toLowerCase().includes(q) || m.en.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q));
    return MODULES.filter((m) => m.cat === tab);
  }, [tab, query]);

  const active = MODULES.find((m) => m.id === selected) ?? list[0];
  const isOn = (id: string) => !!store.mods[id]?.on;
  const countOn = (cat: Category) => MODULES.filter((m) => m.cat === cat && isOn(m.id)).length;

  useEffect(() => {
    if (active && active.cat !== tab && !query) setTab(active.cat);
  }, [selected]);

  const fontStack =
    fontFamily === 'Handjet' ? "'Handjet', sans-serif" : fontFamily === 'Mono' ? "'JetBrains Mono', monospace" : fontFamily === 'Bold' ? "'Onest', sans-serif" : "'Onest', sans-serif";

  return (
    <div className="pmenu" style={{ ['--pm-anim' as any]: `${0.3 / animSpeed}s` }}>
      <div
        className={`pmenu__backdrop ${blur ? 'is-blur' : ''}`}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      />

      <div
        className={`pmenu__win pmenu--${menuStyle.toLowerCase()}`}
        style={{
          ['--pm-radius' as any]: `${menuRadius}px`,
          ['--pm-accent' as any]: accent,
          ['--pm-scale' as any]: menuScale,
          ['--pm-font' as any]: `${fontSize}px`,
          ['--pm-font-family' as any]: fontStack,
          ['--pm-glow' as any]: glow ? `0 0 42px ${accent}44` : '0 24px 70px rgba(0,0,0,.6)',
        }}
      >
        {showSnow && (
          <div className="pmenu__noise" aria-hidden="true">
            {Array.from({ length: 24 }).map((_, i) => (
              <span key={i} style={{ ['--i' as any]: i }} />
            ))}
          </div>
        )}

        <header className="pmenu__head">
          <div className="pmenu__brand">
            <span className="pmenu__logo">
              <Icon name="cube" size={16} stroke={2} />
            </span>
            <div className="pmenu__brand-text">
              <strong>OBSIDIAN</strong>
              <em>visuals {store.enabledCount}</em>
            </div>
          </div>

          <label className="pmenu__search">
            <Icon name="search" size={14} />
            <input ref={searchRef} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск функции…  Ctrl+F" />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Очистить">
                <Icon name="close" size={12} />
              </button>
            )}
          </label>

          <div className="pmenu__profile">
            <SkinHead nick={store.profile.nick} model={store.profile.model} size={26} />
            <span>{store.profile.nick}</span>
          </div>

          <button type="button" className="pmenu__close" onClick={onClose} aria-label="Закрыть">
            <Icon name="close" size={15} />
          </button>
        </header>

        <div className="pmenu__body">
          <nav className="pmenu__rail">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pmenu__tab ${tab === c.id && !query ? 'is-active' : ''}`}
                style={{ ['--tab-color' as any]: c.color }}
                onClick={() => {
                  setTab(c.id);
                  setQuery('');
                  const first = MODULES.find((m) => m.cat === c.id);
                  if (first) setSelected(first.id);
                }}
              >
                <Icon name={c.icon} size={16} />
                <span className="pmenu__tab-name">{c.name}</span>
                <span className="pmenu__tab-badge">{countOn(c.id)}</span>
              </button>
            ))}

            <div className="pmenu__rail-foot">
              <button type="button" className={`pmenu__hudbtn ${hudEditor ? 'is-on' : ''}`} onClick={toggleHudEditor}>
                <Icon name="grid" size={14} />
                HUD Editor
              </button>
              <p className="pmenu__hint">
                <kbd>RShift</kbd> — меню · <kbd>ESC</kbd> — закрыть
              </p>
            </div>
          </nav>

          <section className="pmenu__list">
            <div className="pmenu__list-head">
              <span>{query ? 'Результаты поиска' : CATEGORIES.find((c) => c.id === tab)?.ru}</span>
              <em>
                {list.filter((m) => isOn(m.id)).length}/{list.length}
              </em>
            </div>
            <div className="pmenu__scroll">
              {list.map((m) => (
                <div
                  key={m.id}
                  className={`prow ${selected === m.id ? 'is-selected' : ''} ${isOn(m.id) ? 'is-on' : ''}`}
                  onClick={() => setSelected(m.id)}
                >
                  <span className="prow__ring" style={{ ['--row-color' as any]: CATEGORIES.find((c) => c.id === m.cat)?.color }} />
                  <div className="prow__text">
                    <strong>{m.name}</strong>
                    <em>{m.en}</em>
                  </div>
                  {store.mods[m.id]?.key && <span className="prow__key">{store.mods[m.id]?.key}</span>}
                  <Switch
                    small
                    on={isOn(m.id)}
                    onChange={() => {
                      store.toggleMod(m.id);
                      setSelected(m.id);
                    }}
                  />
                </div>
              ))}
              {!list.length && <div className="pmenu__empty">Ничего не найдено</div>}
            </div>
          </section>

          <aside className="pmenu__detail">
            {active ? (
              <>
                <div className="pdetail__head">
                  <div>
                    <h3>{active.name}</h3>
                    <em>{active.en}</em>
                  </div>
                  <Switch on={isOn(active.id)} onChange={() => store.toggleMod(active.id)} />
                </div>
                <p className="pdetail__desc">{active.desc}</p>
                <div className="pdetail__chip">
                  <span style={{ background: CATEGORIES.find((c) => c.id === active.cat)?.color }} />
                  {CATEGORIES.find((c) => c.id === active.cat)?.name}
                  <i>{isOn(active.id) ? 'включено' : 'выключено'}</i>
                </div>

                <div className="pdetail__scroll">
                  <Preview mod={active} store={store} />
                  {active.settings?.length ? (
                    active.settings.map((s) => <SettingRow key={s.id} mod={active} setting={s} store={store} />)
                  ) : (
                    <div className="pmenu__empty">У этой функции нет настроек</div>
                  )}
                  <BindRow mod={active} store={store} />
                </div>

                <div className="pdetail__foot">
                  <button
                    type="button"
                    className="pdetail__reset"
                    onClick={() => {
                      for (const s of active.settings ?? []) store.setModValue(active.id, s.id, s.value);
                      store.setModKey(active.id, active.defKey ?? null);
                    }}
                  >
                    <Icon name="refresh" size={13} /> Сбросить настройки
                  </button>
                </div>
              </>
            ) : (
              <div className="pmenu__empty">Выберите функцию</div>
            )}
          </aside>
        </div>

        <footer className="pmenu__foot">
          <span className="pmenu__foot-note">
            <Icon name="check" size={12} /> Настройки сохраняются автоматически
          </span>
          <span className="pmenu__foot-right">
            ПКМ по функции — быстрый сброс · <kbd>RShift</kbd> закрыть
          </span>
        </footer>
      </div>
    </div>
  );
}
