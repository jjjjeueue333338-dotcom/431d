import { useEffect, useMemo, useState } from 'react';
import { CATEGORIES, MODULES, type Category, type ModDef } from '../data/modules';
import type { AppStore } from '../lib/store';
import { Btn, Card, Icon, Select, Slider, Toggle } from './ui';

function KeyBadge({ id, store, compact = false }: { id: string; store: AppStore; compact?: boolean }) {
  const [capturing, setCapturing] = useState(false);
  const key = store.mods[id]?.key ?? null;

  useEffect(() => {
    if (!capturing) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        store.setModKey(id, null);
      } else {
        const label = e.key.length === 1 ? e.key.toUpperCase() : e.key.replace('Arrow', '');
        store.setModKey(id, label);
      }
      setCapturing(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [capturing, id, store]);

  return (
    <button type="button" className={`keybadge ${capturing ? 'is-capturing' : ''} ${compact ? 'keybadge--sm' : ''}`} onClick={() => setCapturing(true)} title="Назначить клавишу">
      {capturing ? '…' : key ?? '—'}
    </button>
  );
}

function ModuleSettings({ mod, store }: { mod: ModDef; store: AppStore }) {
  if (!mod.settings?.length) return <div className="modsettings modsettings--empty">У модуля нет настроек.</div>;
  return (
    <div className="modsettings">
      {mod.settings.map((s) => {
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
        if (s.type === 'color') {
          return (
            <div key={s.id} className="modsettings__color">
              <span>{s.label}</span>
              <label className="colorswatch" style={{ background: String(value) }}>
                <input type="color" value={String(value)} onChange={(e) => store.setModValue(mod.id, s.id, e.target.value)} />
              </label>
            </div>
          );
        }
        return (
          <div className="modsettings__toggle" key={s.id}>
            <span>{s.label}</span>
            <Toggle small on={!!value} onChange={(v) => store.setModValue(mod.id, s.id, v)} />
          </div>
        );
      })}
    </div>
  );
}

export function ClientView({ store, onOpenGame, toast }: { store: AppStore; onOpenGame: () => void; toast: (m: string) => void }) {
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [open, setOpen] = useState<string | null>(null);
  const [onlyEnabled, setOnlyEnabled] = useState(false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODULES.filter((m) => {
      if (cat !== 'all' && m.cat !== cat) return false;
      if (onlyEnabled && !store.mods[m.id]?.on) return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.desc.toLowerCase().includes(q);
    });
  }, [query, cat, onlyEnabled, store.mods]);

  const grouped = CATEGORIES.map((c) => ({ ...c, items: list.filter((m) => m.cat === c.id) })).filter((g) => g.items.length);

  return (
    <div className="view view--client">
      <header className="view__head">
        <div>
          <h2>Функции клиента</h2>
          <p>
            {store.enabledCount} из {MODULES.length} активно · настройки сохраняются автоматически
          </p>
        </div>
        <div className="view__head-actions">
          <Btn variant="soft" icon="eye" onClick={onOpenGame}>
            Открыть меню
          </Btn>
          <Btn
            variant="ghost"
            icon="refresh"
            onClick={() => {
              store.resetMods();
              toast('Конфигурация сброшена');
            }}
          >
            Сброс
          </Btn>
        </div>
      </header>

      <div className="toolbar">
        <label className="searchbox">
          <Icon name="search" size={15} />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Найти модуль…" />
        </label>
        <div className="filterchips">
          <button type="button" className={`filterchip ${cat === 'all' ? 'is-active' : ''}`} onClick={() => setCat('all')}>
            Все
          </button>
          {CATEGORIES.map((c) => (
            <button key={c.id} type="button" className={`filterchip ${cat === c.id ? 'is-active' : ''}`} onClick={() => setCat(c.id)} style={{ ['--cat-color' as any]: c.color }}>
              <i style={{ background: c.color }} />
              {c.ru}
            </button>
          ))}
        </div>
        <button type="button" className={`switchline ${onlyEnabled ? 'is-on' : ''}`} onClick={() => setOnlyEnabled((v) => !v)}>
          <span className="switchline__box">{onlyEnabled && <Icon name="check" size={12} />}</span>
          Только включённые
        </button>
      </div>

      <div className="modgrid">
        {grouped.map((group) => (
          <div className="modgroup" key={group.id}>
            <div className="modgroup__head" style={{ ['--cat-color' as any]: group.color }}>
              <span className="modgroup__dot" />
              <span>{group.name}</span>
              <em>{group.ru}</em>
              <span className="modgroup__count">
                {group.items.filter((m) => store.mods[m.id]?.on).length}/{group.items.length}
              </span>
            </div>
            <div className="modgroup__body">
              {group.items.map((mod) => {
                const st = store.mods[mod.id];
                const isOpen = open === mod.id;
                return (
                  <div key={mod.id} className={`modrow ${st?.on ? 'is-on' : ''} ${isOpen ? 'is-open' : ''}`} style={{ ['--cat-color' as any]: group.color }}>
                    <div className="modrow__main">
                      <button
                        type="button"
                        className="modrow__toggle"
                        onClick={() => store.toggleMod(mod.id)}
                        aria-label={st?.on ? 'Выключить' : 'Включить'}
                      >
                        <span className="modrow__box">{st?.on && <Icon name="check" size={12} stroke={2.6} />}</span>
                      </button>
                      <button type="button" className="modrow__name" onClick={() => setOpen(isOpen ? null : mod.id)}>
                        <strong>{mod.name}</strong>
                        <em>{mod.en} · {mod.desc}</em>
                      </button>
                      <KeyBadge id={mod.id} store={store} compact />
                      <button type="button" className={`modrow__chev ${isOpen ? 'is-open' : ''}`} onClick={() => setOpen(isOpen ? null : mod.id)} aria-label="Настройки">
                        <Icon name="chevron" size={14} />
                      </button>
                    </div>
                    {isOpen && <ModuleSettings mod={mod} store={store} />}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        {!grouped.length && (
          <Card className="empty-card">
            <Icon name="search" size={22} />
            <p>По запросу «{query}» ничего не нашлось.</p>
            <Btn
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery('');
                setCat('all');
                setOnlyEnabled(false);
              }}
            >
              Сбросить фильтры
            </Btn>
          </Card>
        )}
      </div>
    </div>
  );
}
