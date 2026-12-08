export const QUESTS = [
  {
    id: 'sq_musicbox', title: 'Колыбельная', giver: 'Мими', finalFlag: 'sq_musicbox_done',
    desc: 'У мамы Мими была музыкальная шкатулка. Стражи забрали её, когда уводили маму. Мими хочет, чтобы шкатулка снова играла.',
    steps: [
      { text: 'Поговорить с Мими в Котле', flag: 'sq_musicbox_start' },
      { text: 'Найти шкатулку в конторе надзирателя на станции', flag: 'sq_musicbox_found' },
      { text: 'Вернуть шкатулку Мими', flag: 'sq_musicbox_done' },
    ],
    reward: [['cogs', 60]],
  },
  {
    id: 'sq_brother', title: 'Пропавший брат', giver: 'Ильза', finalFlag: 'sq_brother_done',
    desc: 'Брат Ильзы, Томас, не вернулся с Перегонной станции. Его имя есть в списке узников.',
    steps: [
      { text: 'Поговорить с Ильзой', flag: 'sq_brother_start' },
      { text: 'Освободить клетки на станции', flag: 'ch1_freed' },
      { text: 'Рассказать Ильзе, что Томас жив', flag: 'sq_brother_done' },
    ],
    reward: [['cogs', 40]],
  },
  {
    id: 'sq_package', title: 'Доставка', giver: 'Шульц', finalFlag: 'sq_package_done',
    desc: 'Шульц просит передать свёрток рабочему в цеху мануфактуры. Взамен обещает пропуск и кое-что ещё.',
    steps: [
      { text: 'Взять свёрток у Шульца', flag: 'sq_package_start' },
      { text: 'Передать свёрток рабочему в цеху', flag: 'sq_package_done' },
    ],
    reward: [['cogs', 50], ['ammo_coils', 6]],
  },
  {
    id: 'sq_grave', title: 'Долг мёртвых', giver: 'Садовник', finalFlag: 'sq_grave_done',
    desc: 'Старый садовник каждую неделю носит цветы на могилу жены. Сегодня он не может встать. Цветок лежит в сарайчике.',
    steps: [
      { text: 'Поговорить со старым садовником', flag: 'sq_grave_start' },
      { text: 'Взять латунный цветок в сарайчике', flag: 'sq_grave_flower' },
      { text: 'Положить цветок на могилу', flag: 'sq_grave_done' },
    ],
    reward: [['cogs', 30]],
  },
];
