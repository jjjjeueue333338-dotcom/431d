import { Icon, SkinHead } from './ui';
import type { Profile } from '../lib/store';

export type View = 'play' | 'client' | 'settings' | 'logs' | 'game';

const NAV: { id: View; label: string; icon: string; hint: string }[] = [
  { id: 'play', label: 'Играть', icon: 'play', hint: 'Запуск и версии' },
  { id: 'client', label: 'Клиент', icon: 'grid', hint: 'Модули и бинды' },
  { id: 'settings', label: 'Настройки', icon: 'sliders', hint: 'Java, память, HUD' },
  { id: 'logs', label: 'Консоль', icon: 'terminal', hint: 'Логи запуска' },
  { id: 'game', label: 'В игре', icon: 'eye', hint: 'Превью HUD' },
];

export function Sidebar({
  view,
  setView,
  profile,
  enabledCount,
  version,
}: {
  view: View;
  setView: (v: View) => void;
  profile: Profile;
  enabledCount: number;
  version: string;
}) {
  return (
    <aside className="sidebar">
      <nav className="sidebar__nav">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`navitem ${view === item.id ? 'is-active' : ''} ${item.id === 'game' ? 'navitem--game' : ''}`}
            onClick={() => setView(item.id)}
          >
            <Icon name={item.icon} size={18} />
            <span className="navitem__label">{item.label}</span>
            <span className="navitem__hint">{item.hint}</span>
            {item.id === 'client' && <span className="navitem__badge">{enabledCount}</span>}
          </button>
        ))}
      </nav>

      <div className="sidebar__meta">
        <div className="version-chip">
          <span className="version-chip__dot" />
          <span>{version}</span>
          <span className="version-chip__type">release</span>
        </div>
        <p className="sidebar__note">
          Клиент встроен в лаунчер: включите модули — и они применятся при следующем запуске игры.
        </p>
      </div>

      <button type="button" className="profile-card" onClick={() => setView('settings')}>
        <SkinHead nick={profile.nick} model={profile.model} size={40} />
        <div className="profile-card__text">
          <span className="profile-card__nick">{profile.nick}</span>
          <span className="profile-card__type">{profile.premium ? 'Microsoft' : 'Офлайн-режим'}</span>
        </div>
        <Icon name="chevron" size={14} />
      </button>
    </aside>
  );
}
