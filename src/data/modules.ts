/* ══════════════════════════════════════════════════════════════════════════
   Каталог функций — набор как в PulseVisuals:
   Visuals · HUD · Utilities · Cosmetics (+ оформление меню)
   Никаких боевых читов (KillAura, Flight, Speed, Reach и т.п.) — только визуал,
   интерфейс и серверные утилиты.
   ══════════════════════════════════════════════════════════════════════════ */

export type Category = 'visuals' | 'hud' | 'utils' | 'cosmetic' | 'theme';

export interface ModSetting {
  id: string;
  label: string;
  type: 'slider' | 'select' | 'toggle' | 'color';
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
  en: string;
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

export const CATEGORIES: { id: Category; name: string; ru: string; color: string; icon: string }[] = [
  { id: 'visuals', name: 'Visuals', ru: 'Визуал', color: '#a78bfa', icon: 'eye' },
  { id: 'hud', name: 'HUD', ru: 'Интерфейс', color: '#39d0ff', icon: 'grid' },
  { id: 'utils', name: 'Utilities', ru: 'Утилиты', color: '#ffd166', icon: 'bolt' },
  { id: 'cosmetic', name: 'Cosmetics', ru: 'Косметика', color: '#ff5ec4', icon: 'sparkles' },
  { id: 'theme', name: 'Theme', ru: 'Оформление', color: '#7cf03c', icon: 'sliders' },
];

const num = (id: string, label: string, value: number, min: number, max: number, step = 1, unit = ''): ModSetting => ({
  id,
  label,
  type: 'slider',
  value,
  min,
  max,
  step,
  unit,
});

const one = (id: string, label: string, value: string, options: string[]): ModSetting => ({
  id,
  label,
  type: 'select',
  value,
  options,
});

const sw = (id: string, label: string, value: boolean): ModSetting => ({ id, label, type: 'toggle', value });

const col = (id: string, label: string, value: string): ModSetting => ({ id, label, type: 'color', value });

export const MODULES: ModDef[] = [
  /* ══ VISUALS ══════════════════════════════════════════════════════════ */
  {
    id: 'aspect',
    name: 'Соотношение сторон',
    en: 'Aspect Ratio',
    cat: 'visuals',
    desc: 'Растягивает картинку под нестандартный монитор',
    defKey: 'X',
    settings: [one('mode', 'Режим', '4:3', ['16:9', '4:3', '21:9', 'Своё']), num('custom', 'Своё значение', 1.45, 0.9, 2.2, 0.05, 'x')],
  },
  {
    id: 'crosshair',
    name: 'Прицел',
    en: 'Custom Crosshair',
    cat: 'visuals',
    desc: 'Форма, цвет и реакция прицела на попадания',
    defOn: true,
    settings: [
      one('style', 'Стиль', 'Крест', ['Vanilla', 'Точка', 'Крест', 'Круг', 'Динамический']),
      col('color', 'Цвет', '#ffffff'),
      num('size', 'Размер', 14, 4, 34, 1, ' px'),
      num('gap', 'Зазор', 3, 0, 12, 1, ' px'),
      sw('hitmarker', 'Хитмаркер', true),
    ],
  },
  {
    id: 'fullbright',
    name: 'Полная яркость',
    en: 'Full Bright',
    cat: 'visuals',
    desc: 'Освещает мир и пещеры без факелов',
    defOn: true,
    defKey: 'K',
    settings: [num('gamma', 'Яркость', 8, 1, 16, 0.5), one('mode', 'Режим', 'Gamma', ['Gamma', 'Night Vision', 'Flat'])],
  },
  {
    id: 'hitbox',
    name: 'Хитбоксы',
    en: 'Hitbox Customizer',
    cat: 'visuals',
    desc: 'Обводка хитбоксов игроков и мобов',
    defKey: 'H',
    settings: [one('mode', 'Стиль', 'Обводка', ['Обводка', 'Уголки', 'Заливка']), col('color', 'Цвет', '#a78bfa'), num('width', 'Толщина', 1.5, 0.5, 4, 0.5, ' px'), num('alpha', 'Прозрачность', 75, 10, 100, 5, '%')],
  },
  {
    id: 'particles',
    name: 'Частицы удара',
    en: 'Hit Particles',
    cat: 'visuals',
    desc: 'Частицы при ударе по игроку или мобу',
    defOn: true,
    settings: [one('type', 'Тип', 'Искры', ['Искры', 'Звёзды', 'Сердечки', 'Взрыв', 'Крит']), col('color', 'Цвет', '#a78bfa'), col('critColor', 'Цвет крита', '#ff4d6d'), num('count', 'Количество', 14, 4, 40, 1), num('size', 'Размер', 1, 0.5, 3, 0.1, 'x')],
  },
  {
    id: 'hitcolor',
    name: 'Цвет удара',
    en: 'Hit Color',
    cat: 'visuals',
    desc: 'Красит моба в момент получения урона',
    settings: [col('color', 'Цвет', '#ff4d6d'), num('duration', 'Длительность', 220, 60, 600, 20, ' мс'), sw('crit', 'Крит — другой цвет', true), col('critColor', 'Цвет крита', '#ffffff')],
  },
  {
    id: 'hitbubble',
    name: 'Hit Bubble',
    en: 'Hit Bubble',
    cat: 'visuals',
    desc: 'Пузырь вокруг цели при попадании',
    settings: [col('color', 'Цвет', '#39d0ff'), num('size', 'Размер', 1.2, 0.5, 3, 0.1, 'x'), num('duration', 'Длительность', 320, 100, 900, 20, ' мс')],
  },
  {
    id: 'damagenumbers',
    name: 'Урон цифрами',
    en: 'Damage Numbers',
    cat: 'visuals',
    desc: 'Всплывающие числа нанесённого урона',
    defOn: true,
    settings: [num('scale', 'Размер', 1, 0.6, 2.5, 0.1, 'x'), col('normal', 'Обычный', '#ffd166'), col('crit', 'Крит', '#ff4d6d'), num('lifetime', 'Время жизни', 900, 300, 2000, 100, ' мс')],
  },
  {
    id: 'jumpcircles',
    name: 'Круги прыжка',
    en: 'Jump Circles',
    cat: 'visuals',
    desc: 'Кольца и частицы при прыжке и приземлении',
    defOn: true,
    settings: [one('mode', 'Режим', 'Оба', ['Кольцо', 'Частицы', 'Оба']), col('color', 'Цвет', '#a78bfa'), num('size', 'Радиус', 60, 20, 180, 5, ' px'), num('duration', 'Длительность', 700, 200, 1600, 50, ' мс')],
  },
  {
    id: 'animations',
    name: 'Анимации',
    en: 'Swing Animations',
    cat: 'visuals',
    desc: 'Стиль взмаха предмета в руке',
    defOn: true,
    settings: [one('style', 'Стиль', 'Smooth', ['Vanilla', '1.7', 'Smooth', 'Sigma', 'Spin', 'Push', 'Down']), num('speed', 'Скорость', 1, 0.5, 2, 0.05, 'x'), sw('viewmodel', 'Движение руки', true)],
  },
  {
    id: 'customhand',
    name: 'Настройка руки',
    en: 'Custom Hand',
    cat: 'visuals',
    desc: 'Позиция, масштаб и поворот предмета',
    defOn: true,
    settings: [num('posX', 'Сдвиг X', 0, -80, 80, 1, ' px'), num('posY', 'Сдвиг Y', 0, -80, 80, 1, ' px'), num('scale', 'Масштаб', 1, 0.5, 2, 0.05, 'x'), num('rotate', 'Поворот', -14, -60, 60, 1, '°')],
  },
  {
    id: 'hitsound',
    name: 'Звук удара',
    en: 'Hit Sound',
    cat: 'visuals',
    desc: 'Кастомные звуки попаданий и комбо',
    settings: [one('sound', 'Звук', 'Ding', ['Bell', 'Ding', 'Skeet', 'Pop', 'Crit', 'Anvil', 'Orb']), num('volume', 'Громкость', 40, 0, 100, 5, '%'), sw('combo', 'Рост тона в комбо', true)],
  },
  {
    id: 'rendertweaks',
    name: 'Render Tweaks',
    en: 'Render Tweaks',
    cat: 'visuals',
    desc: 'Убирает эффекты, мешающие в PvP',
    defOn: true,
    settings: [sw('weather', 'Без погоды', true), sw('hurtcam', 'Без тряски', true), sw('fire', 'Без оверлея огня', true), sw('bossbar', 'Скрыть босс-бар', false), sw('totem', 'Без анимации тотема', true)],
  },
  {
    id: 'timechanger',
    name: 'Time Changer',
    en: 'Time Changer',
    cat: 'visuals',
    desc: 'Меняет время суток только у вас',
    defKey: 'B',
    settings: [one('time', 'Время', 'Закат', ['Утро', 'День', 'Закат', 'Ночь']), sw('custom', 'Свой цвет неба', false), col('sky', 'Цвет неба', '#a78bfa')],
  },
  {
    id: 'worldcustomizer',
    name: 'World Customizer',
    en: 'World Customizer',
    cat: 'visuals',
    desc: 'Туман, небо и дальность прорисовки',
    settings: [num('fog', 'Туман', 30, 0, 100, 5, '%'), one('sky', 'Небо', 'Закат', ['Ваниль', 'Закат', 'Ночь', 'Космос']), num('distance', 'Прорисовка', 12, 2, 32, 1, ' чанк')],
  },
  {
    id: 'worldparticles',
    name: 'Частицы мира',
    en: 'World Particles',
    cat: 'visuals',
    desc: 'Снег, звёзды или листья вокруг',
    settings: [one('mode', 'Эффект', 'Снег', ['Нет', 'Снег', 'Звёзды', 'Листья', 'Пыль']), num('density', 'Плотность', 40, 5, 100, 5, '%'), num('speed', 'Скорость', 1, 0.2, 2.5, 0.1, 'x')],
  },
  {
    id: 'targetesp',
    name: 'Target ESP',
    en: 'Target ESP',
    cat: 'visuals',
    desc: 'Подсветка цели: призрак, круг, орбита',
    defOn: true,
    defKey: 'R',
    settings: [one('mode', 'Режим', 'Glow', ['Glow', 'Ghost', 'Круг', 'Орбита']), col('color', 'Цвет', '#a78bfa'), num('range', 'Дистанция', 48, 8, 128, 8, ' бл'), sw('hp', 'Полоса HP', true)],
  },
  {
    id: 'tracers',
    name: 'Tracers',
    en: 'Tracer Lines',
    cat: 'visuals',
    desc: 'Линии от прицела до игроков и мобов',
    settings: [one('mode', 'Стиль', 'Линия', ['Линия', 'Градиент', 'Пунктир', 'Glow']), col('color', 'Цвет', '#39d0ff'), num('range', 'Дистанция', 64, 8, 256, 8, ' бл'), sw('mobs', 'Показывать мобов', false)],
  },
  {
    id: 'nametags',
    name: 'NameTags',
    en: 'NameTags',
    cat: 'visuals',
    desc: 'Ник, HP и дистанция над игроками',
    defOn: true,
    settings: [num('scale', 'Масштаб', 1, 0.6, 2, 0.05, 'x'), sw('hp', 'Полоса HP', true), sw('dist', 'Дистанция', false), col('color', 'Цвет', '#ffffff')],
  },
  {
    id: 'streamer',
    name: 'Streamer Mod',
    en: 'Streamer Mod',
    cat: 'visuals',
    desc: 'Скрывает ник и координаты на стриме',
    settings: [sw('nick', 'Скрыть ник', true), sw('coords', 'Скрыть координаты', true), sw('ip', 'Скрыть IP сервера', false)],
  },
  {
    id: 'markers',
    name: 'Метки',
    en: 'Markers',
    cat: 'visuals',
    desc: 'Метка смерти и маяк на событие',
    defOn: true,
    settings: [sw('death', 'Метка смерти', true), sw('beacon', 'Маяк', true), col('color', 'Цвет', '#ff4d6d'), sw('beam', 'Луч в небо', true)],
  },
  {
    id: 'itemoverlay',
    name: 'Item Overlay',
    en: 'Item Overlay',
    cat: 'visuals',
    desc: 'Прочность и обводка предметов',
    defOn: true,
    settings: [sw('durability', 'Счётчик прочности', true), col('outline', 'Обводка', '#a78bfa'), sw('glint', 'Подсветка зачарований', true)],
  },
  {
    id: 'fluid',
    name: 'Fluid',
    en: 'Fluid',
    cat: 'visuals',
    desc: 'Убирает темноту в лаве и воде',
    settings: [sw('lava', 'Лава', true), sw('water', 'Вода', true)],
  },
  {
    id: 'predictions',
    name: 'Predictions',
    en: 'Trajectory Preview',
    cat: 'visuals',
    desc: 'Траектория перлов, лука и зелий',
    defOn: true,
    settings: [one('mode', 'Для чего', 'Оба', ['Перлы', 'Лук', 'Оба']), col('color', 'Цвет', '#7cf03c'), num('width', 'Толщина', 2, 1, 4, 0.5, ' px')],
  },
  {
    id: 'freelook',
    name: 'Freelook',
    en: 'Freelook',
    cat: 'visuals',
    desc: 'Осмотр камерой без поворота тела',
    defKey: 'V',
    settings: [sw('invert', 'Инверсия', false), num('sens', 'Чувствительность', 1, 0.3, 3, 0.1, 'x')],
  },
  {
    id: 'zoom',
    name: 'Zoom',
    en: 'Smooth Zoom',
    cat: 'visuals',
    desc: 'Плавное приближение по клавише',
    defKey: 'C',
    settings: [num('fov', 'Приближение', 25, 10, 60, 1, '°'), num('smooth', 'Плавность', 0.5, 0, 1, 0.05), sw('wheel', 'Колесо мыши', true)],
  },
  {
    id: 'soundcontroller',
    name: 'Sound Controller',
    en: 'Sound Controller',
    cat: 'visuals',
    desc: 'Отдельная громкость ударов и музыки',
    settings: [num('master', 'Общая', 100, 0, 100, 5, '%'), num('hits', 'Удары', 60, 0, 100, 5, '%'), num('music', 'Музыка', 30, 0, 100, 5, '%')],
  },

  /* ══ HUD ══════════════════════════════════════════════════════════════ */
  {
    id: 'watermark',
    name: 'Watermark',
    en: 'Watermark',
    cat: 'hud',
    desc: 'Логотип с FPS и пингом',
    defOn: true,
    settings: [one('style', 'Стиль', 'Pulse', ['Pulse', 'Glass', 'Minimal']), sw('fps', 'FPS', true), sw('ping', 'Пинг', true), sw('logo', 'Логотип', true)],
  },
  {
    id: 'keystrokes',
    name: 'Keystrokes',
    en: 'Keystrokes',
    cat: 'hud',
    desc: 'Нажатия клавиш и пробел',
    defOn: true,
    settings: [one('style', 'Стиль', 'Классика', ['Классика', 'Квадраты', 'Полоски']), sw('space', 'Пробел', true), sw('mouse', 'ЛКМ / ПКМ', true), col('color', 'Акцент', '#a78bfa')],
  },
  {
    id: 'cps',
    name: 'CPS',
    en: 'CPS Counter',
    cat: 'hud',
    desc: 'Счётчик кликов в секунду',
    defOn: true,
    settings: [one('style', 'Стиль', 'Право', ['Право', 'Право/Лево', 'Полоса']), col('color', 'Цвет', '#a78bfa')],
  },
  {
    id: 'armorhud',
    name: 'Armor HUD',
    en: 'Armor HUD',
    cat: 'hud',
    desc: 'Броня и прочность без инвентаря',
    defOn: true,
    settings: [one('style', 'Стиль', 'Классика', ['Классика', 'Компакт', 'Проценты']), sw('dur', 'Прочность', true)],
  },
  {
    id: 'potionstatus',
    name: 'Potion Status',
    en: 'Potion Status',
    cat: 'hud',
    desc: 'Активные эффекты и таймеры',
    defOn: true,
    settings: [one('style', 'Стиль', 'Pulse', ['Pulse', 'Классика']), sw('timers', 'Таймеры', true), sw('icons', 'Иконки', true)],
  },
  {
    id: 'cooldowns',
    name: 'Cooldowns HUD',
    en: 'Cooldowns HUD',
    cat: 'hud',
    desc: 'Откаты перла, голд-яблока и тотема',
    defOn: true,
    settings: [sw('pearl', 'Перл', true), sw('gapple', 'Голд-яблоко', true), sw('totem', 'Тотем', true), sw('chorus', 'Хорус', false)],
  },
  {
    id: 'targethud',
    name: 'Target HUD',
    en: 'Target HUD',
    cat: 'hud',
    desc: 'Ник, HP, броня и дистанция цели',
    defOn: true,
    settings: [one('style', 'Стиль', 'Pulse', ['Pulse', 'Minimal', 'Классика']), sw('armor', 'Броня', true), sw('dist', 'Дистанция', true)],
  },
  {
    id: 'hotkeys',
    name: 'Hot Keys',
    en: 'Hot Keys',
    cat: 'hud',
    desc: 'Список активных функций и биндов',
    settings: [one('style', 'Стиль', 'Список', ['Список', 'Плитка']), sw('binds', 'Показывать бинды', true)],
  },
  {
    id: 'saturation',
    name: 'Saturation HUD',
    en: 'Saturation HUD',
    cat: 'hud',
    desc: 'Уровень сытости и насыщения',
    defOn: true,
    settings: [one('style', 'Стиль', 'Полоса', ['Полоса', 'Числа', 'Иконки']), col('color', 'Цвет', '#ffd166')],
  },
  {
    id: 'coords',
    name: 'Координаты',
    en: 'Coordinates',
    cat: 'hud',
    desc: 'XYZ, биом, FPS и скорость',
    defOn: true,
    settings: [sw('xyz', 'XYZ', true), sw('fps', 'FPS', true), sw('biome', 'Биом', true), sw('speed', 'Скорость', false)],
  },
  {
    id: 'island',
    name: 'Dynamic Island',
    en: 'Dynamic Island',
    cat: 'hud',
    desc: 'Всплывающие уведомления сверху',
    defOn: true,
    settings: [one('pos', 'Позиция', 'Сверху', ['Сверху', 'Снизу', 'Справа']), num('duration', 'Длительность', 2200, 800, 5000, 100, ' мс'), sw('sound', 'Звук', false)],
  },

  /* ══ UTILITIES ════════════════════════════════════════════════════════ */
  {
    id: 'autoeat',
    name: 'AutoEat',
    en: 'AutoEat',
    cat: 'utils',
    desc: 'Ест при низком голоде',
    settings: [num('hunger', 'Порог голода', 16, 1, 20, 1), num('delay', 'Задержка', 150, 0, 600, 10, ' мс')],
  },
  {
    id: 'autopotion',
    name: 'AutoPotion',
    en: 'AutoPotion',
    cat: 'utils',
    desc: 'Пьёт зелья скорости и невидимости',
    settings: [one('potion', 'Зелье', 'Скорость', ['Скорость', 'Невидимость', 'Огнестойкость']), num('seconds', 'За N секунд', 8, 1, 30, 1, ' с')],
  },
  {
    id: 'autoreconnect',
    name: 'AutoReconnect',
    en: 'AutoReconnect',
    cat: 'utils',
    desc: 'Перезаходит на сервер после вылета',
    defOn: true,
    settings: [num('delay', 'Задержка', 3, 1, 30, 1, ' с'), sw('cancel', 'Отмена по C', true)],
  },
  {
    id: 'autorespawn',
    name: 'AutoRespawn',
    en: 'AutoRespawn',
    cat: 'utils',
    desc: 'Автоматическое возрождение',
    defOn: true,
    settings: [sw('command', 'Отправлять команду', false), one('cmd', 'Команда', '/spawn', ['/spawn', '/home', '/warp pvp'])],
  },
  {
    id: 'autoleave',
    name: 'AutoLeave',
    en: 'AutoLeave',
    cat: 'utils',
    desc: 'Выходит с сервера при опасности',
    settings: [one('trigger', 'Триггер', 'Near', ['Near', 'Свой список']), num('radius', 'Радиус', 30, 5, 100, 5, ' бл')],
  },
  {
    id: 'fastexp',
    name: 'Fast EXP',
    en: 'Fast EXP',
    cat: 'utils',
    desc: 'Быстро бросает опыт',
    settings: [num('delay', 'Задержка', 40, 0, 300, 10, ' мс')],
  },
  {
    id: 'fakeplayer',
    name: 'FakePlayer',
    en: 'FakePlayer',
    cat: 'utils',
    desc: 'Фейковый игрок для тестов на спавне',
    settings: [one('nick', 'Ник', 'Obsidian', ['Obsidian', 'Steve', 'Alex']), sw('hits', 'Реагировать на удары', true)],
  },
  {
    id: 'totemtracker',
    name: 'TotemTracker',
    en: 'TotemTracker',
    cat: 'utils',
    desc: 'Сообщает, когда у цели слетел тотем',
    settings: [sw('chat', 'Писать в чат', true), sw('sound', 'Звук', true)],
  },
  {
    id: 'fastswap',
    name: 'FastSwap',
    en: 'FastSwap / Item Swap',
    cat: 'utils',
    desc: 'Мгновенная смена предметов в хотбаре',
    defKey: 'F',
    settings: [num('delay', 'Задержка', 60, 0, 300, 10, ' мс'), sw('autouse', 'Сразу использовать', true)],
  },
  {
    id: 'lockslot',
    name: 'Lock Slot',
    en: 'Lock Slot',
    cat: 'utils',
    desc: 'Защищает слоты от случайного выброса',
    settings: [num('from', 'Слот с', 1, 1, 9, 1), num('to', 'Слот по', 2, 1, 9, 1)],
  },
  {
    id: 'elytraswap',
    name: 'ElytraSwap',
    en: 'ElytraSwap',
    cat: 'utils',
    desc: 'Меняет элитры и нагрудник одной кнопкой',
    defKey: 'G',
    settings: [num('delay', 'Задержка', 80, 0, 300, 10, ' мс')],
  },
  {
    id: 'itemscroller',
    name: 'Item Scroller',
    en: 'Item Scroller',
    cat: 'utils',
    desc: 'Быстрое перемещение предметов в инвентаре',
    settings: [num('speed', 'Скорость', 2, 1, 5, 1, 'x')],
  },
  {
    id: 'highlighter',
    name: 'Item Highlighter',
    en: 'Item Highlighter',
    cat: 'utils',
    desc: 'Подсвечивает нужные ресурсы в инвентаре',
    settings: [one('set', 'Набор', 'PvP', ['PvP', 'Ресурсы', 'Донат']), col('color', 'Цвет', '#7cf03c')],
  },
  {
    id: 'pickuplogger',
    name: 'Item Pickup Logger',
    en: 'Item Pickup Logger',
    cat: 'utils',
    desc: 'Пишет в чат о подобранных предметах',
    settings: [sw('chat', 'В чат', true), one('filter', 'Фильтр', 'Все', ['Все', 'Только донат'])],
  },
  {
    id: 'shulkerpreview',
    name: 'Shulker Preview',
    en: 'Shulker Preview',
    cat: 'utils',
    desc: 'Показывает содержимое шалкера на Shift',
    defKey: 'Z',
    settings: [sw('latency', 'Через задержку', false)],
  },
  {
    id: 'shifttab',
    name: 'ShiftTab',
    en: 'ShiftTab',
    cat: 'utils',
    desc: 'Автоматически приседает на критах',
    settings: [num('delay', 'Задержка', 30, 0, 200, 5, ' мс')],
  },
  {
    id: 'healinghelper',
    name: 'Healing Helper',
    en: 'Healing Helper',
    cat: 'utils',
    desc: 'Подсказывает, когда лечиться',
    settings: [num('hp', 'Порог HP', 8, 1, 20, 1), col('color', 'Цвет', '#ff4d6d')],
  },
  {
    id: 'keymouse',
    name: 'Key Mouse',
    en: 'Key Mouse',
    cat: 'utils',
    desc: 'Автоматизация действий, когда вы AFK',
    defKey: 'J',
    settings: [one('action', 'Действие', 'Pearl', ['Pearl', 'Снежок', 'Яйцо', 'Пласт']), num('delay', 'Интервал', 4, 1, 30, 1, ' с')],
  },

  /* ══ COSMETICS ════════════════════════════════════════════════════════ */
  {
    id: 'chinahat',
    name: 'China Hat',
    en: 'China Hat',
    cat: 'cosmetic',
    desc: 'Косичка-шляпа с настройкой цвета',
    defOn: true,
    settings: [col('color', 'Цвет', '#ff5ec4'), num('size', 'Размер', 1, 0.5, 2, 0.1, 'x'), num('height', 'Высота', 1, 0.5, 2, 0.1, 'x'), sw('rainbow', 'Радуга', false)],
  },
  {
    id: 'nimbus',
    name: 'Nimbus',
    en: 'Nimbus',
    cat: 'cosmetic',
    desc: 'Нимб над головой',
    settings: [col('color', 'Цвет', '#ffd166'), num('size', 'Размер', 1, 0.5, 2, 0.1, 'x'), sw('spin', 'Вращение', true)],
  },
  {
    id: 'trails',
    name: 'Trails',
    en: 'Trails',
    cat: 'cosmetic',
    desc: 'След за персонажем',
    defOn: true,
    settings: [one('mode', 'Стиль', 'Glow', ['Линия', 'Лента', 'Glow', 'Pulse']), col('color', 'Цвет', '#a78bfa'), num('length', 'Длина', 60, 10, 160, 5, ' px'), num('width', 'Толщина', 3, 1, 10, 1, ' px'), sw('rainbow', 'Радуга', false)],
  },
  {
    id: 'wings',
    name: 'Крылья',
    en: 'Wings',
    cat: 'cosmetic',
    desc: 'Анимированные крылья за спиной',
    settings: [one('style', 'Стиль', 'Ангел', ['Ангел', 'Демон', 'Дракон']), col('color', 'Цвет', '#ffffff'), num('size', 'Размер', 1, 0.5, 2, 0.1, 'x'), sw('flap', 'Взмахи', true)],
  },
  {
    id: 'pet',
    name: 'Питомец',
    en: 'Pet',
    cat: 'cosmetic',
    desc: 'Питомец, который летает рядом',
    settings: [one('type', 'Тип', 'Кот', ['Кот', 'Пёс', 'Дракон', 'Блоб']), col('color', 'Цвет', '#39d0ff'), num('size', 'Размер', 1, 0.5, 2, 0.1, 'x')],
  },
  {
    id: 'cloak',
    name: 'Плащ',
    en: 'Cloak',
    cat: 'cosmetic',
    desc: 'Плащ с узором на спине',
    settings: [one('pattern', 'Узор', 'Градиент', ['Градиент', 'Полосы', 'Лого', 'Пиксель']), col('color', 'Цвет', '#a78bfa')],
  },
  {
    id: 'backpack',
    name: 'Рюкзак',
    en: 'Backpack',
    cat: 'cosmetic',
    desc: 'Рюкзак за спиной',
    settings: [col('color', 'Цвет', '#8a5a2b'), one('size', 'Размер', 'Средний', ['Малый', 'Средний', 'Большой'])],
  },
  {
    id: 'emotes',
    name: 'Эмоции',
    en: 'Emotes',
    cat: 'cosmetic',
    desc: 'Анимации эмоций по клавише',
    defKey: 'Y',
    settings: [one('emote', 'Эмоция', 'Волна', ['Волна', 'Танец', 'Смех', 'Сердце']), sw('particles', 'Частицы', true)],
  },

  /* ══ THEME ════════════════════════════════════════════════════════════ */
  {
    id: 'menustyle',
    name: 'Стиль меню',
    en: 'Menu Style',
    cat: 'theme',
    desc: 'Glass, Solid или Minimal',
    defOn: true,
    settings: [one('style', 'Стиль', 'Glass', ['Glass', 'Solid', 'Minimal']), num('radius', 'Скругление', 14, 0, 26, 1, ' px'), num('scale', 'Масштаб', 1, 0.85, 1.15, 0.05, 'x')],
  },
  {
    id: 'menuaccent',
    name: 'Акцент меню',
    en: 'Accent Theme',
    cat: 'theme',
    desc: 'Цвет подсветки и переключателей',
    defOn: true,
    settings: [col('color', 'Цвет', '#a78bfa'), sw('gradient', 'Градиент', true), sw('glow', 'Свечение', true)],
  },
  {
    id: 'menuanim',
    name: 'Анимации меню',
    en: 'Menu Animations',
    cat: 'theme',
    desc: 'Появление, наведение и переходы',
    defOn: true,
    settings: [num('speed', 'Скорость', 1, 0.5, 2, 0.05, 'x'), sw('blur', 'Размытие фона', true), sw('snow', 'Частицы в меню', true)],
  },
  {
    id: 'font',
    name: 'Шрифт',
    en: 'Font',
    cat: 'theme',
    desc: 'Гарнитура и размер текста меню',
    defOn: true,
    settings: [one('family', 'Шрифт', 'Onest', ['Onest', 'Handjet', 'Mono', 'Bold']), num('size', 'Размер', 13, 11, 17, 1, ' px')],
  },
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

/** Функции, которые реально меняют картинку в превью */
export const VISUAL_MODULES = [
  'aspect',
  'crosshair',
  'fullbright',
  'hitbox',
  'particles',
  'hitcolor',
  'hitbubble',
  'damagenumbers',
  'jumpcircles',
  'animations',
  'customhand',
  'rendertweaks',
  'timechanger',
  'worldcustomizer',
  'worldparticles',
  'targetesp',
  'tracers',
  'nametags',
  'streamer',
  'markers',
  'itemoverlay',
  'predictions',
  'zoom',
  'chinahat',
  'nimbus',
  'trails',
  'wings',
  'pet',
  'cloak',
  'backpack',
];

export const HUD_MODULES = ['watermark', 'keystrokes', 'cps', 'armorhud', 'potionstatus', 'cooldowns', 'targethud', 'hotkeys', 'saturation', 'coords', 'island'];
