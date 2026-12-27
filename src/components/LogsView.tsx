import { useEffect, useRef, useState } from 'react';
import type { AppStore } from '../lib/store';
import { Btn, Card, Icon } from './ui';

export function LogsView({ store, toast }: { store: AppStore; toast: (m: string) => void }) {
  const [filter, setFilter] = useState('');
  const [follow, setFollow] = useState(true);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (follow && boxRef.current) boxRef.current.scrollTop = boxRef.current.scrollHeight;
  }, [store.logs, follow]);

  const lines = store.logs.filter((l) => !filter || l.msg.toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="view view--logs">
      <header className="view__head">
        <div>
          <h2>Консоль</h2>
          <p>{store.logs.length} записей · вывод лаунчера и клиента</p>
        </div>
        <div className="view__head-actions">
          <Btn
            variant="ghost"
            size="sm"
            icon="download"
            onClick={() => {
              navigator.clipboard?.writeText(store.logs.map((l) => `[${l.t}] ${l.msg}`).join('\n'));
              toast('Лог скопирован в буфер обмена');
            }}
          >
            Копировать
          </Btn>
          <Btn variant="ghost" size="sm" icon="trash" onClick={store.clearLogs}>
            Очистить
          </Btn>
        </div>
      </header>

      <Card className="console">
        <div className="console__bar">
          <div className="console__dots">
            <i />
            <i />
            <i />
          </div>
          <label className="console__search">
            <Icon name="search" size={13} />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Фильтр по тексту…" />
          </label>
          <button type="button" className={`switchline switchline--sm ${follow ? 'is-on' : ''}`} onClick={() => setFollow((v) => !v)}>
            <span className="switchline__box">{follow && <Icon name="check" size={11} />}</span>
            Автоскролл
          </button>
        </div>
        <div className="console__body" ref={boxRef}>
          {lines.map((l, i) => (
            <div key={i} className={`console__line console__line--${l.kind}`}>
              <span className="console__time">{l.t}</span>
              <span className="console__kind">{l.kind === 'err' ? 'ERR' : l.kind === 'warn' ? 'WRN' : l.kind === 'ok' ? 'OK ' : 'INF'}</span>
              <span className="console__msg">{l.msg}</span>
            </div>
          ))}
          {!lines.length && <div className="console__empty">Пусто. Запустите игру, чтобы увидеть вывод.</div>}
        </div>
      </Card>
    </div>
  );
}
