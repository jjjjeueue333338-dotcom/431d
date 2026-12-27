import { formatGB } from '../lib/store';
import { Btn, Icon } from './ui';

export interface Stage {
  key: string;
  label: string;
  status: 'pending' | 'active' | 'done';
  detail?: string;
}

export function LaunchOverlay({
  open,
  version,
  percent,
  stages,
  logs,
  done,
  error,
  ram,
  java,
  real,
  onCancel,
  onEnterGame,
  onClose,
}: {
  open: boolean;
  version: string;
  percent: number;
  stages: Stage[];
  logs: string[];
  done: boolean;
  error?: string | null;
  ram: number;
  java: string;
  real: boolean;
  onCancel: () => void;
  onEnterGame: () => void;
  onClose: () => void;
}) {
  if (!open) return null;
  const r = 54;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(100, percent) / 100) * c;

  return (
    <div className="launch">
      <div className="launch__backdrop" />
      <div className="launch__panel">
        <div className="launch__left">
          <div className="launch__ring">
            <svg viewBox="0 0 128 128" width="128" height="128">
              <circle cx="64" cy="64" r={r} className="ring-bg" />
              <circle cx="64" cy="64" r={r} className="ring-fg" strokeDasharray={`${dash} ${c}`} />
            </svg>
            <div className="launch__ring-text">
              <strong>{Math.round(percent)}%</strong>
              <em>{done ? 'готово' : error ? 'ошибка' : 'загрузка'}</em>
            </div>
          </div>
          <div className="launch__ver">
            Minecraft <strong>{version}</strong>
          </div>
          <div className="launch__meta">
            <span>
              <Icon name="bolt" size={12} /> {formatGB(ram)} JVM
            </span>
            <span>
              <Icon name="cup" size={12} /> Java {java}
            </span>
            <span>
              <Icon name="cube" size={12} /> {real ? 'реальный запуск' : 'демо-сборка'}
            </span>
          </div>
        </div>

        <div className="launch__right">
          <header className="launch__head">
            <h3>{error ? 'Не удалось запустить' : done ? 'Игра готова' : 'Сборка версии'}</h3>
            <span className="launch__sub">{error ? 'подробности в консоли' : done ? 'мир ждёт' : 'не закрывайте лаунчер'}</span>
          </header>

          <ol className="stages">
            {stages.map((s) => (
              <li key={s.key} className={`stage stage--${s.status}`}>
                <span className="stage__icon">
                  {s.status === 'done' ? <Icon name="check" size={11} stroke={3} /> : s.status === 'active' ? <span className="spinner" /> : <span className="stage__idle" />}
                </span>
                <span className="stage__label">{s.label}</span>
                <span className="stage__detail">{s.detail}</span>
              </li>
            ))}
          </ol>

          <div className="launch__log">
            {logs.slice(-4).map((l, i) => (
              <div key={i} className="launch__logline">
                <span>›</span>
                {l}
              </div>
            ))}
          </div>

          {error && <div className="launch__error">{error}</div>}

          <div className="launch__actions">
            {error ? (
              <Btn variant="soft" icon="back" onClick={onClose}>
                Вернуться
              </Btn>
            ) : done ? (
              <>
                <Btn variant="primary" icon="play" onClick={onEnterGame}>
                  Открыть превью клиента
                </Btn>
                <Btn variant="ghost" onClick={onClose}>
                  Закрыть
                </Btn>
              </>
            ) : (
              <Btn variant="ghost" icon="close" onClick={onCancel}>
                Отменить
              </Btn>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
