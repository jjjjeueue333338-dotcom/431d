import { bridge, isElectron, isShell } from '../lib/api';
import { Icon } from './ui';

export function TitleBar({ version }: { version: string }) {
  return (
    <header className="titlebar">
      <div className="titlebar__brand">
        <span className="logo-mark">
          <Icon name="cube" size={15} stroke={1.9} />
        </span>
        <span className="titlebar__name">
          OBSIDIAN <em>CLIENT</em>
        </span>
        <span className="titlebar__tag">v{version}</span>
      </div>

      <div className="titlebar__hint">
        {isShell
          ? 'portable-сборка · RShift — ClickGUI'
          : isElectron
            ? 'RShift — ClickGUI · правый клик по модулю — настройки'
            : 'Веб-превью · RShift — ClickGUI'}
      </div>

      {isElectron && !isShell ? (
        <div className="titlebar__controls">
          <button type="button" onClick={() => bridge?.window('minimize')} aria-label="Свернуть">
            <Icon name="minimize" size={14} />
          </button>
          <button type="button" onClick={() => bridge?.window('maximize')} aria-label="Развернуть">
            <Icon name="maximize" size={12} />
          </button>
          <button type="button" className="is-close" onClick={() => bridge?.window('close')} aria-label="Закрыть">
            <Icon name="close" size={14} />
          </button>
        </div>
      ) : (
        <div className="titlebar__controls titlebar__controls--fake">
          <span className="dot" />
          <span className="dot" />
          <span className="dot dot--on" />
        </div>
      )}
    </header>
  );
}
