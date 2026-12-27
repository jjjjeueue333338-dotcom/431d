import { useMemo, useRef, useState } from 'react';
import { MODULES, moduleById } from '../data/modules';
import { formatGB, type AppStore } from '../lib/store';
import { isElectron } from '../lib/api';
import { Btn, Card, Icon, Select, Slider, Toggle, useClickOutside } from './ui';

export interface JavaInfo {
  found: boolean;
  version?: string;
  major?: number;
  path?: string;
  error?: string;
}

const SERVERS = [
  { name: 'Obsidian PvP', ip: 'pvp.obsidian.gg', ping: 12, online: 1842, mode: '1.8.9 – 1.21', tag: 'PvP' },
  { name: 'Anarchy Hub', ip: 'play.anarchy.gg', ping: 46, online: 6230, mode: '1.21.4', tag: 'Выживание' },
  { name: 'SkyLine', ip: 'mc.skyline.su', ping: 24, online: 981, mode: '1.20.1', tag: 'SkyBlock' },
];

export function PlayView({
  store,
  versions,
  version,
  setVersion,
  onPlay,
  onOpenGame,
  javaInfo,
  javaChecking,
  onCheckJava,
  launchInfo,
  toast,
}: {
  store: AppStore;
  versions: { id: string; type?: string }[];
  version: string;
  setVersion: (v: string) => void;
  onPlay: () => void;
  onOpenGame: () => void;
  javaInfo: JavaInfo | null;
  javaChecking: boolean;
  onCheckJava: () => void;
  launchInfo: { at: string; duration: number } | null;
  toast: (msg: string) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const pickerRef = useClickOutside<HTMLDivElement>(() => setPickerOpen(false));

  const enabled = useMemo(() => Object.entries(store.mods).filter(([, m]) => m.on), [store.mods]);
  const filtered = versions.filter((v) => v.id.includes(query.trim())).slice(0, 60);
  const ramText = formatGB(store.settings.ram);

  return (
    <div className="view view--play">
      <section className="hero">
        <img className="hero__img" src="./hero-day.jpg" alt="" draggable={false} />
        <div className="hero__shade" />
        <div className="hero__grid" />

        <div className="hero__top">
          <div className="chips">
            <span className={`chip ${store.enabledCount ? 'chip--live' : ''}`}>
              <span className="chip__dot" />
              Клиент {store.enabledCount ? 'активен' : 'выключен'}
            </span>
            <span className="chip">
              <Icon name="bolt" size={13} /> {store.enabledCount} / {MODULES.length} функций
            </span>
            <span className="chip chip--ghost">{version}</span>
          </div>
        </div>

        <div className="hero__body">
          <p className="hero__eyebrow">
            <span>OBSIDIAN</span> CLIENT · LAUNCHER
          </p>
          <h1 className="hero__title">
            Твой мир.
            <br />
            Твои правила.
          </h1>
          <p className="hero__sub">
            Лаунчер собирает и запускает любую версию Minecraft, а клиент добавляет визуал: прицелы,
            частицы, Target ESP, HUD и косметику — как PulseVisuals, только своё.
          </p>
        </div>

        <div className="hero__actions">
          <div className="version-picker" ref={pickerRef}>
            <button type="button" className="version-picker__btn" onClick={() => setPickerOpen((v) => !v)}>
              <span className="version-picker__label">Версия</span>
              <span className="version-picker__value">{version}</span>
              <Icon name="chevron" size={16} className={pickerOpen ? 'rot90' : ''} />
            </button>
            {pickerOpen && (
              <div className="version-picker__pop">
                <div className="version-picker__search">
                  <Icon name="search" size={14} />
                  <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Поиск версии…" />
                </div>
                <div className="version-picker__list">
                  {filtered.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`version-picker__item ${v.id === version ? 'is-active' : ''}`}
                      onClick={() => {
                        setVersion(v.id);
                        setPickerOpen(false);
                      }}
                    >
                      <span>{v.id}</span>
                      <span className="version-picker__type">{v.type ?? 'release'}</span>
                      {v.id === version && <Icon name="check" size={14} />}
                    </button>
                  ))}
                  {!filtered.length && <div className="version-picker__empty">Ничего не найдено</div>}
                </div>
              </div>
            )}
          </div>

          <button type="button" className="playbtn" onClick={onPlay}>
            <span className="playbtn__glow" />
            <Icon name="play" size={26} stroke={0} className="playbtn__icon" />
            <span className="playbtn__text">
              <strong>ИГРАТЬ</strong>
              <em>
                {ramText} · Java {javaInfo?.found ? javaInfo.major : '—'}
              </em>
            </span>
          </button>

          <button type="button" className="hero__quick" onClick={onOpenGame}>
            <Icon name="eye" size={17} />
            <span>
              Превью клиента
              <em>меню Visuals / HUD / Utils</em>
            </span>
          </button>
        </div>
      </section>

      <div className="play-grid">
        <Card className="client-card" title="Клиент" icon="sparkles" extra={<span className="tag tag--accent">{store.enabledCount} вкл.</span>}>
          <div className="client-card__slider">
            <Slider
              label="Масштаб HUD"
              value={store.settings.hudScale}
              min={0.7}
              max={1.5}
              step={0.05}
              unit="x"
              onChange={(v) => store.setSettings({ hudScale: v })}
            />
          </div>
          <div className="client-card__list">
            {enabled.slice(0, 6).map(([id, m]) => {
              const def = moduleById(id);
              if (!def) return null;
              return (
                <button key={id} type="button" className="minimod" onClick={() => store.toggleMod(id)} title="Выключить">
                  <span className="minimod__dot" data-cat={def.cat} />
                  <span className="minimod__name">{def.name}</span>
                  {m.key && <kbd>{m.key}</kbd>}
                  <Icon name="check" size={13} />
                </button>
              );
            })}
            {!enabled.length && <div className="empty-note">Все модули выключены — чистый ванильный опыт.</div>}
          </div>
          <div className="client-card__foot">
            <Btn variant="soft" icon="grid" onClick={() => onOpenGame()}>
              Открыть меню клиента
            </Btn>
            <span className="hint-text">RShift в игре</span>
          </div>
        </Card>

        <Card className="java-card" title="Окружение" icon="cup" extra={<span className={`tag ${javaInfo?.found ? 'tag--ok' : 'tag--warn'}`}>{javaInfo?.found ? 'Java найдена' : isElectron ? 'Java не найдена' : 'Веб-превью'}</span>}>
          <div className="kv">
            <span>Java</span>
            <strong>{javaChecking ? 'Поиск…' : javaInfo?.found ? `${javaInfo.version}` : isElectron ? 'Установите JDK 17+' : 'Не проверяется в браузере'}</strong>
          </div>
          <div className="kv">
            <span>Путь</span>
            <strong className="kv__mono">{javaInfo?.path ?? '—'}</strong>
          </div>
          <div className="kv">
            <span>Память</span>
            <strong>{ramText} / {formatGB(store.settings.totalRam)}</strong>
          </div>
          <div className="kv">
            <span>Разрешение</span>
            <strong>
              {store.settings.fullscreen ? 'Полный экран' : `${store.settings.width}×${store.settings.height}`}
            </strong>
          </div>
          <div className="java-card__foot">
            <Btn variant="ghost" icon="refresh" size="sm" onClick={onCheckJava}>
              Проверить Java
            </Btn>
            <Btn variant="ghost" icon="folder" size="sm" onClick={() => toast('Папка игры откроется в установленном лаунчере')}>
              .minecraft
            </Btn>
          </div>
        </Card>

        <Card className="servers-card" title="Серверы" icon="users" extra={<span className="tag">{SERVERS.reduce((a, s) => a + s.online, 0).toLocaleString('ru-RU')} онлайн</span>}>
          {SERVERS.map((s) => (
            <button
              key={s.ip}
              type="button"
              className="server"
              onClick={() => {
                toast(`Подключение к ${s.name}…`);
              }}
            >
              <span className="server__bars" data-ping={s.ping < 30 ? 3 : s.ping < 80 ? 2 : 1}>
                <i />
                <i />
                <i />
              </span>
              <span className="server__main">
                <strong>{s.name}</strong>
                <em>
                  {s.ip} · {s.mode}
                </em>
              </span>
              <span className="server__tag">{s.tag}</span>
              <span className="server__ping">{s.ping} ms</span>
            </button>
          ))}
        </Card>

        <Card className="launch-card" title="Последний запуск" icon="clock">
          {launchInfo ? (
            <>
              <div className="kv">
                <span>Время</span>
                <strong>{launchInfo.at}</strong>
              </div>
              <div className="kv">
                <span>Сборка</span>
                <strong>
                  {version} · {store.settings.ram / 1024} ГБ
                </strong>
              </div>
              <div className="kv">
                <span>Длительность</span>
                <strong>{(launchInfo.duration / 1000).toFixed(1)} с</strong>
              </div>
            </>
          ) : (
            <div className="empty-note">Ещё не запускали. Нажмите «Играть», чтобы проверить сборку версии.</div>
          )}
          <div className="launch-card__hint">
            <Icon name="info" size={14} />
            При первом запуске библиотеки и ассеты скачиваются в папку клиента.
          </div>
        </Card>
      </div>
    </div>
  );
}
