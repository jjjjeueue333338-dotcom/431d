export type Category = 'combat' | 'movement' | 'player' | 'render' | 'world' | 'misc';

export interface ModSetting {
  id: string;
  label: string;
  type: 'slider' | 'select' | 'toggle';
  value: number | string | boolean;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: string[];
}

export interface ModDef {
  id: string;
  name: string;
  cat: Category;
  desc: string;
  defKey?: string;
  defOn?: boolean;
  settings?: ModSetting[];
}

export interface ModState {
  on: boolean;
  key: string | null;
  values: Record<string, number | string | boolean>;
}

export const CATEGORIES: { id: Category; name: string; ru: string; color: string }[] = [
  { id: 'combat', name: 'Combat', ru: 'Бой', color: '#ff4d6d' },
  { id: 'movement', name: 'Movement', ru: 'Движение', color: '#39d0ff' },
  { id: 'player', name: 'Player', ru: 'Игрок', color: '#ffd166' },
  { id: 'render', name: 'Render', ru: 'Рендер', color: '#a78bfa' },
  { id: 'world', name: 'World', ru: 'Мир', color: '#7cf03c' },
  { id: 'misc', name: 'Misc', ru: 'Разное', color: '#ff9f45' },
];

const slider = (id: string, label: string, value: number, min: number, max: number, step = 0.1, unit = ''): ModSetting => ({
  id,
  label,
  type: 'slider',
  value,
  min,
  max,
  step,
  unit,
});

const select = (id: string, label: string, value: string, options: string[]): ModSetting => ({
  id,
  label,
  type: 'select',
  value,
  options,
});

export const MODULES: ModDef[] = [
  // ── Combat ────────────────────────────────────────────────────────────────
  {
    id: 'killaura',
    name: 'KillAura',
    cat: 'combat',
    desc: 'Автоматическая атака ближайших целей',
    defKey: 'R',
    settings: [slider('range', 'Дистанция', 3.6, 3, 6, 0.1, ' бл'), slider('cps', 'CPS', 12, 1, 20, 1), select('mode', 'Режим', 'Single', ['Single', 'Switch', 'Multi']), slider('fov', 'FOV', 120, 30, 360, 5, '°')],
  },
  {
    id: 'criticals',
    name: 'Criticals',
    cat: 'combat',
    desc: 'Критические удары без прыжка',
    settings: [select('mode', 'Режим', 'Packet', ['Packet', 'Jump', 'MiniJump'])],
  },
  {
    id: 'autoclicker',
    name: 'AutoClicker',
    cat: 'combat',
    desc: 'Автоматические клики левой кнопкой',
    defKey: 'G',
    settings: [slider('cps', 'CPS', 10, 1, 20, 1), slider('jitter', 'Разброс', 0.4, 0, 3, 0.1), select('button', 'Кнопка', 'Левая', ['Левая', 'Правая'])],
  },
  {
    id: 'velocity',
    name: 'Velocity',
    cat: 'combat',
    desc: 'Уменьшает отбрасывание от ударов',
    settings: [slider('horizontal', 'Горизонт.', 0, 0, 100, 1, '%'), slider('vertical', 'Вертикаль', 0, 0, 100, 1, '%')],
  },
  {
    id: 'reach',
    name: 'Reach',
    cat: 'combat',
    desc: 'Увеличивает дистанцию удара',
    settings: [slider('range', 'Дистанция', 3.5, 3, 6, 0.1, ' бл')],
  },
  {
    id: 'autototem',
    name: 'AutoTotem',
    cat: 'combat',
    desc: 'Автоматически берёт тотем в офф-хенд',
    settings: [slider('health', 'Порог HP', 8, 1, 20, 0.5)],
  },
  {
    id: 'triggerbot',
    name: 'TriggerBot',
    cat: 'combat',
    desc: 'Атака при наведении на цель',
    settings: [slider('delay', 'Задержка', 60, 0, 500, 10, ' мс')],
  },
  {
    id: 'autopvp',
    name: 'AutoPvP',
    cat: 'combat',
    desc: 'Комбо-ассистент: аура + криты',
    settings: [slider('range', 'Дистанция', 4, 3, 5, 0.1, ' бл')],
  },

  // ── Movement ──────────────────────────────────────────────────────────────
  { id: 'sprint', name: 'Sprint', cat: 'movement', desc: 'Постоянный спринт', defOn: true },
  {
    id: 'speed',
    name: 'Speed',
    cat: 'movement',
    desc: 'Ускорение передвижения',
    settings: [select('mode', 'Режим', 'Vanilla', ['Vanilla', 'YPort', 'Fox', 'Strafe']), slider('amount', 'Скорость', 1.4, 1, 3, 0.1, 'x')],
  },
  {
    id: 'flight',
    name: 'Flight',
    cat: 'movement',
    desc: 'Полёт в режиме выживания',
    defKey: 'F',
    settings: [select('mode', 'Режим', 'Vanilla', ['Vanilla', 'Glide', 'Creative']), slider('speed', 'Скорость', 1.2, 0.5, 4, 0.1, 'x')],
  },
  {
    id: 'step',
    name: 'Step',
    cat: 'movement',
    desc: 'Автоматически поднимается на блоки',
    settings: [slider('height', 'Высота', 1.5, 0.5, 4, 0.1, ' бл')],
  },
  { id: 'nofall', name: 'NoFall', cat: 'movement', desc: 'Отменяет урон от падения' },
  {
    id: 'longjump',
    name: 'LongJump',
    cat: 'movement',
    desc: 'Увеличенный прыжок',
    settings: [slider('boost', 'Буст', 2.2, 1, 6, 0.1, 'x')],
  },
  {
    id: 'timer',
    name: 'Timer',
    cat: 'movement',
    desc: 'Изменяет скорость игрового времени',
    defKey: 'T',
    settings: [slider('speed', 'Множитель', 1.1, 0.3, 3, 0.05, 'x')],
  },
  { id: 'jesus', name: 'Jesus', cat: 'movement', desc: 'Передвижение по воде' },

  // ── Player ────────────────────────────────────────────────────────────────
  {
    id: 'autoarmor',
    name: 'AutoArmor',
    cat: 'player',
    desc: 'Автоматически надевает лучшую броню',
    settings: [slider('delay', 'Задержка', 120, 0, 500, 10, ' мс')],
  },
  {
    id: 'autoeat',
    name: 'AutoEat',
    cat: 'player',
    desc: 'Автоматически ест при голоде',
    settings: [slider('hunger', 'Порог голода', 16, 1, 20, 1)],
  },
  {
    id: 'cheststealer',
    name: 'ChestStealer',
    cat: 'player',
    desc: 'Быстро забирает содержимое сундуков',
    settings: [slider('delay', 'Задержка', 80, 0, 400, 10, ' мс')],
  },
  { id: 'fastplace', name: 'FastPlace', cat: 'player', desc: 'Убирает задержку установки блоков' },
  { id: 'noslow', name: 'NoSlow', cat: 'player', desc: 'Не замедляет при еде и блоках' },
  {
    id: 'scaffold',
    name: 'Scaffold',
    cat: 'player',
    desc: 'Автоматически ставит блоки под ноги',
    settings: [select('mode', 'Режим', 'Normal', ['Normal', 'Tower', 'Legit']), slider('delay', 'Задержка', 60, 0, 300, 10, ' мс')],
  },
  { id: 'invmove', name: 'InventoryMove', cat: 'player', desc: 'Движение при открытом инвентаре' },

  // ── Render ────────────────────────────────────────────────────────────────
  {
    id: 'esp',
    name: 'ESP',
    cat: 'render',
    desc: 'Подсветка игроков сквозь стены',
    defOn: true,
    defKey: 'X',
    settings: [select('mode', 'Стиль', 'Box', ['Box', 'Glow', '2D', 'Wireframe']), select('color', 'Цвет', 'Акцент', ['Акцент', 'Красный', 'Лайм', 'Белый']), slider('range', 'Дистанция', 64, 8, 256, 8, ' бл')],
  },
  {
    id: 'tracers',
    name: 'Tracers',
    cat: 'render',
    desc: 'Линии от прицела до игроков',
    settings: [select('color', 'Цвет', 'Акцент', ['Акцент', 'Красный', 'Лайм', 'Белый'])],
  },
  {
    id: 'nametags',
    name: 'Nametags',
    cat: 'render',
    desc: 'Ник и здоровье над игроками',
    defOn: true,
    settings: [slider('scale', 'Масштаб', 1, 0.6, 2, 0.05, 'x')],
  },
  { id: 'arraylist', name: 'ArrayList', cat: 'render', desc: 'Список активных модулей', defOn: true },
  { id: 'watermark', name: 'Watermark', cat: 'render', desc: 'Логотип клиента с FPS и пингом', defOn: true },
  { id: 'keystrokes', name: 'Keystrokes', cat: 'render', desc: 'Индикатор нажатых клавиш', defOn: true },
  { id: 'coordinates', name: 'Coordinates', cat: 'render', desc: 'Координаты, FPS и направление', defOn: true },
  { id: 'armorhud', name: 'ArmorHUD', cat: 'render', desc: 'Прочность брони и предметов', defOn: true },
  { id: 'potionhud', name: 'PotionHUD', cat: 'render', desc: 'Активные эффекты с таймером', defOn: true },
  {
    id: 'fullbright',
    name: 'FullBright',
    cat: 'render',
    desc: 'Максимальная яркость мира',
    settings: [slider('gamma', 'Гамма', 8, 1, 16, 0.5)],
  },
  {
    id: 'zoom',
    name: 'Zoom',
    cat: 'render',
    desc: 'Приближение по клавише',
    defKey: 'C',
    settings: [slider('fov', 'Приближение', 25, 10, 60, 1, '°')],
  },
  {
    id: 'xray',
    name: 'XRay',
    cat: 'render',
    desc: 'Показывает только руды',
    defKey: 'N',
    settings: [select('ores', 'Руды', 'Все', ['Все', 'Алмаз', 'Незерит', 'Изумруд'])],
  },
  {
    id: 'motionblur',
    name: 'MotionBlur',
    cat: 'render',
    desc: 'Смазывание при движении',
    settings: [slider('strength', 'Сила', 4, 1, 9, 1)],
  },
  {
    id: 'timechanger',
    name: 'TimeChanger',
    cat: 'render',
    desc: 'Меняет время суток на клиенте',
    defKey: 'B',
    settings: [select('time', 'Время', 'Закат', ['День', 'Закат', 'Ночь'])],
  },
  { id: 'hud', name: 'HUD', cat: 'render', desc: 'Пользовательские элементы HUD', settings: [slider('scale', 'Масштаб HUD', 1, 0.7, 1.5, 0.05, 'x')] },

  // ── World ─────────────────────────────────────────────────────────────────
  {
    id: 'nuker',
    name: 'Nuker',
    cat: 'world',
    desc: 'Быстро разрушает блоки вокруг',
    settings: [slider('radius', 'Радиус', 4, 1, 6, 0.5, ' бл')],
  },
  { id: 'fastbreak', name: 'FastBreak', cat: 'world', desc: 'Мгновенное разрушение блоков' },
  { id: 'autotool', name: 'AutoTool', cat: 'world', desc: 'Выбирает лучший инструмент' },
  { id: 'freecam', name: 'FreeCam', cat: 'world', desc: 'Отделяет камеру от игрока', defKey: 'V' },
  {
    id: 'ambience',
    name: 'Ambience',
    cat: 'world',
    desc: 'Атмосферные эффекты (туман, звёзды)',
    defOn: true,
    settings: [select('mode', 'Эффект', 'Туман', ['Туман', 'Звёзды', 'Метель'])],
  },

  // ── Misc ──────────────────────────────────────────────────────────────────
  { id: 'antiafk', name: 'AntiAFK', cat: 'misc', desc: 'Не даёт серверу кикнуть за AFK', defOn: true },
  { id: 'autoreconnect', name: 'AutoReconnect', cat: 'misc', desc: 'Переподключение при вылете', defOn: true },
  { id: 'nameprotect', name: 'NameProtect', cat: 'misc', desc: 'Скрывает ваш ник в интерфейсе', defOn: true },
  { id: 'chatprefix', name: 'ChatPrefix', cat: 'misc', desc: 'Префикс клиента в чате', settings: [select('prefix', 'Префикс', 'OBS', ['OBS', 'OB', '⊕'])] },
  { id: 'discordrpc', name: 'DiscordRPC', cat: 'misc', desc: 'Статус в Discord', defOn: true },
  { id: 'fakelag', name: 'FakeLag', cat: 'misc', desc: 'Задержка пакетов', settings: [slider('ms', 'Задержка', 120, 20, 800, 10, ' мс')] },
];

export const moduleById = (id: string) => MODULES.find((m) => m.id === id);

export function buildDefaultState(): Record<string, ModState> {
  const out: Record<string, ModState> = {};
  for (const m of MODULES) {
    const values: Record<string, number | string | boolean> = {};
    for (const s of m.settings ?? []) values[s.id] = s.value;
    out[m.id] = { on: !!m.defOn, key: m.defKey ?? null, values };
  }
  return out;
}

/* Модули, которые реально влияют на картинку клиента */
export const VISUAL_MODULES = [
  'esp',
  'tracers',
  'nametags',
  'arraylist',
  'watermark',
  'keystrokes',
  'coordinates',
  'armorhud',
  'potionhud',
  'fullbright',
  'zoom',
  'xray',
  'motionblur',
  'timechanger',
  'ambience',
  'killaura',
  'sprint',
];
