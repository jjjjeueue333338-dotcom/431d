import { ACCENTS, formatGB, type AppStore } from '../lib/store';
import { isElectron } from '../lib/api';
import { Btn, Card, Icon, Row, Select, Slider, SkinHead, TextField, Toggle } from './ui';
import type { JavaInfo } from './PlayView';

export function SettingsView({
  store,
  javaInfo,
  javaChecking,
  onCheckJava,
  toast,
  versionCount,
}: {
  store: AppStore;
  javaInfo: JavaInfo | null;
  javaChecking: boolean;
  onCheckJava: () => void;
  toast: (m: string) => void;
  versionCount: number;
}) {
  const { settings, setSettings, profile, setProfile } = store;
  const maxRam = Math.max(2048, Math.min(settings.totalRam || 8192, 32768));

  return (
    <div className="view view--settings">
      <header className="view__head">
        <div>
          <h2>Настройки</h2>
          <p>Профиль, память, Java и внешний вид клиента</p>
        </div>
        <span className="tag tag--accent">
          <Icon name="cube" size={12} /> {versionCount} версий доступно
        </span>
      </header>

      <div className="settings-grid">
        <Card className="account-card" title="Аккаунт" icon="users">
          <div className="account">
            <SkinHead nick={profile.nick} model={profile.model} size={76} />
            <div className="account__fields">
              <TextField value={profile.nick} onChange={(v) => setProfile({ nick: v.slice(0, 16) })} placeholder="Ник" />
              <div className="account__row">
                <Select value={profile.model === 'steve' ? 'Steve' : 'Alex'} options={['Steve', 'Alex']} onChange={(v) => setProfile({ model: v === 'Alex' ? 'alex' : 'steve' })} />
                <span className={`tag ${profile.premium ? 'tag--ok' : 'tag--warn'}`}>{profile.premium ? 'Microsoft' : 'Офлайн'}</span>
              </div>
            </div>
          </div>
          <div className="kv kv--tiny">
            <span>UUID</span>
            <strong className="kv__mono">{profile.uuid}</strong>
          </div>
          <Btn variant="ghost" icon="shield" onClick={() => toast('Вход Microsoft требует client_id приложения — добавьте его в electron/main.cjs')}>
            Войти через Microsoft
          </Btn>
          <p className="micro">Офлайн-режим работает на серверах с online-mode=false и в одиночной игре.</p>
        </Card>

        <Card title="Производительность" icon="bolt">
          <Slider label="Оперативная память для JVM" value={settings.ram} min={1024} max={maxRam} step={512} onChange={(v) => setSettings({ ram: v })} />
          <div className="ramchips">
            {[2048, 4096, 6144, 8192, 12288].filter((v) => v <= maxRam).map((v) => (
              <button key={v} type="button" className={`ramchip ${settings.ram === v ? 'is-active' : ''}`} onClick={() => setSettings({ ram: v })}>
                {formatGB(v)}
              </button>
            ))}
          </div>
          <div className="rambar">
            <span style={{ width: `${Math.min(100, (settings.ram / Math.max(1, settings.totalRam)) * 100)}%` }} />
          </div>
          <Row label="Демо-запуск" hint="Имитация сборки версии без скачивания файлов">
            <Toggle on={settings.demoLaunch} onChange={(v) => setSettings({ demoLaunch: v })} />
          </Row>
          <Row label="Закрывать лаунчер" hint="Сворачивать окно после старта игры">
            <Toggle on={settings.closeOnLaunch} onChange={(v) => setSettings({ closeOnLaunch: v })} />
          </Row>
        </Card>

        <Card title="Java" icon="cup" extra={<span className={`tag ${javaInfo?.found ? 'tag--ok' : 'tag--warn'}`}>{javaInfo?.found ? `Java ${javaInfo.major}` : 'Не найдена'}</span>}>
          <Row label="Путь к java" hint={javaInfo?.path ?? 'Автоопределение по PATH и папкам установки'}>
            <TextField mono value={settings.javaPath} onChange={(v) => setSettings({ javaPath: v })} placeholder="C:\\Program Files\\Java\\…\\bin\\java.exe" />
          </Row>
          <div className="inline-actions">
            <Btn variant="soft" icon="refresh" onClick={onCheckJava} disabled={javaChecking}>
              {javaChecking ? 'Проверяю…' : 'Определить'}
            </Btn>
            <Btn variant="ghost" icon="folder" onClick={() => toast('Укажите полный путь к javaw.exe вручную')}>
              Обзор
            </Btn>
          </div>
          <p className="micro">
            {javaInfo?.found
              ? `${javaInfo.version}. Для версий 1.17+ нужна Java 17, для 1.20.5+ — Java 21.`
              : isElectron
                ? 'Установите JDK (adoptium.net) или укажите путь вручную — без Java игра не запустится.'
                : 'В веб-превью проверка Java недоступна, она работает в установленном .exe.'}
          </p>
        </Card>

        <Card title="Окно игры" icon="maximize">
          <Row label="Разрешение">
            <Select
              value={`${settings.width}×${settings.height}`}
              options={['854×480', '1280×720', '1600×900', '1920×1080', '2560×1440']}
              onChange={(v) => {
                const [w, h] = v.split('×').map(Number);
                setSettings({ width: w, height: h });
              }}
            />
          </Row>
          <Row label="Полный экран" hint="Запускать игру в полноэкранном режиме">
            <Toggle on={settings.fullscreen} onChange={(v) => setSettings({ fullscreen: v })} />
          </Row>
          <Row label="Папка игры" hint={settings.gameDir || 'По умолчанию: %APPDATA%\\.obsidian-client'}>
            <TextField mono value={settings.gameDir} onChange={(v) => setSettings({ gameDir: v })} placeholder="авто" />
          </Row>
        </Card>

        <Card title="Внешний вид клиента" icon="sparkles">
          <div className="accent-row">
            <span className="row__label">Акцентный цвет</span>
            <div className="swatches">
              {ACCENTS.map((c) => (
                <button key={c} type="button" className={`swatch ${settings.accent === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => setSettings({ accent: c })} aria-label={c} />
              ))}
            </div>
          </div>
          <Slider label="Масштаб HUD" value={settings.hudScale} min={0.7} max={1.5} step={0.05} unit="x" onChange={(v) => setSettings({ hudScale: v })} />
          <Row label="Анимации" hint="Плавные переходы интерфейса">
            <Toggle on={settings.animations} onChange={(v) => setSettings({ animations: v })} />
          </Row>
          <Row label="Размытие панелей" hint="Glass-эффект меню визуалов">
            <Toggle on={settings.blur} onChange={(v) => setSettings({ blur: v })} />
          </Row>
          <Row label="Звуки интерфейса" hint="Клики и уведомления">
            <Toggle on={settings.sounds} onChange={(v) => setSettings({ sounds: v })} />
          </Row>
        </Card>

        <Card title="О клиенте" icon="info">
          <div className="about">
            <div className="about__logo">
              <Icon name="cube" size={30} />
            </div>
            <div>
              <strong>Obsidian Client 1.0.0</strong>
              <em>Launcher + Visual Client · Electron {isElectron ? '(desktop)' : '(web preview)'}</em>
            </div>
          </div>
          <div className="kv">
            <span>Сборка</span>
            <strong>2026.12 · stable</strong>
          </div>
          <div className="kv">
            <span>Модулей</span>
            <strong>{Object.keys(store.mods).length}</strong>
          </div>
          <div className="kv">
            <span>Платформа</span>
            <strong>{isElectron ? (navigator.userAgent.includes('Windows') ? 'Windows' : 'Desktop') : 'Browser'}</strong>
          </div>
          <Btn
            variant="ghost"
            icon="trash"
            onClick={() => {
              localStorage.clear();
              toast('Локальные настройки удалены — перезапустите лаунчер');
            }}
          >
            Сбросить всё
          </Btn>
        </Card>
      </div>
    </div>
  );
}
