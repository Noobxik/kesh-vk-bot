import type { BuildingMap, FloorNumber, FloorPlan, GraphEdge, GraphNode, MapRoom } from './model.js';

/**
 * Поэтажный план корпуса ГБПОУ Колледж «Царицыно» (ул. Домодедовская, д. 24, корп. 7).
 *
 * Схематичное расположение помещений:
 * - Нижний (главный учебный) корпус:
 *   - 1 этаж: по центру снизу — Главный вход и открытый холл с турникетами;
 *     ВСЯ правая часть после входа — большой Гардероб (не кабинет);
 *     слева от входа в нижнем ряду — 109 и 108 (поменяны местами);
 *     в верхнем ряду — Приёмная/студофис (101), Учебная часть (102), Администрация (103, 104),
 *     Воспитательный отдел (105), аудитории 106 и 107 (без мастерских и медпункта).
 * - Верхний (спортивно-актовый) корпус:
 *   - 1 этаж: слева у лестницы — 110 и 111, справа — столовая.
 *   - 2 этаж: слева — спортзал и раздевалки, по центру — лестница, справа — Актовый зал.
 *   - 3 этаж: женская раздевалка у лестницы, второй свет над Спортзалом и Актовым залом.
 * - Центральный крытый переход соединяет корпуса ТОЛЬКО на 1 этаже.
 */

function buildAcademicWing(floor: FloorNumber): {
  rooms: MapRoom[];
  nodes: GraphNode[];
  edges: GraphEdge[];
} {
  const f = `f${floor}`;

  // Ось коридора главного корпуса: y = 434 (в холсте 920 x 580)
  const nodes: GraphNode[] = [
    { id: `${f}-a1`, floor, x: 112, y: 434 },
    { id: `${f}-a2`, floor, x: 218, y: 434 },
    {
      id: `stairs-${floor}`,
      floor,
      x: 314,
      y: 434,
      label: `Левая лестница · ${floor} этаж`,
      isQrPoint: true,
      qrTitle: `${floor} этаж · у левой лестницы`,
      isStairs: true,
    },
    { id: `${f}-ac`, floor, x: 460, y: 434, label: `Центральный холл · ${floor} этаж` },
    {
      id: `stairs-right-${floor}`,
      floor,
      x: 606,
      y: 434,
      label: `Правая лестница · ${floor} этаж`,
      isStairs: true,
    },
    { id: `${f}-a3`, floor, x: 706, y: 434 },
    { id: `${f}-a4`, floor, x: 808, y: 434 },
  ];

  const edges: GraphEdge[] = [
    { from: `${f}-a1`, to: `${f}-a2`, weight: 10, kind: 'walk' },
    { from: `${f}-a2`, to: `stairs-${floor}`, weight: 9, kind: 'walk' },
    { from: `stairs-${floor}`, to: `${f}-ac`, weight: 14, kind: 'walk' },
    { from: `${f}-ac`, to: `stairs-right-${floor}`, weight: 14, kind: 'walk' },
    { from: `stairs-right-${floor}`, to: `${f}-a3`, weight: 10, kind: 'walk' },
    { from: `${f}-a3`, to: `${f}-a4`, weight: 10, kind: 'walk' },
  ];

  type RoomDef = {
    id?: string;
    code: string;
    name: string;
    isNumberedRoom?: boolean;
    category: MapRoom['category'];
    x: number;
    y: number;
    w: number;
    h: number;
    doorNodeId: string;
  };

  const topRow: RoomDef[] = floor === 1
    ? [
      { code: '101', name: 'Студенческий офис', isNumberedRoom: true, category: 'admin', x: 58, y: 342, w: 102, h: 72, doorNodeId: `${f}-a1` },
      { code: '102', name: 'Учебная часть', isNumberedRoom: true, category: 'admin', x: 166, y: 342, w: 110, h: 72, doorNodeId: `${f}-a2` },
      { code: '103', name: 'Администрация', isNumberedRoom: true, category: 'admin', x: 352, y: 342, w: 74, h: 72, doorNodeId: `${f}-ac` },
      { code: '104', name: 'Зам. директора', isNumberedRoom: true, category: 'admin', x: 494, y: 342, w: 74, h: 72, doorNodeId: `${f}-ac` },
      { code: '105', name: 'Кураторы групп', isNumberedRoom: true, category: 'admin', x: 644, y: 342, w: 104, h: 72, doorNodeId: `${f}-a3` },
      { code: '106', name: 'Иностранный язык', isNumberedRoom: true, category: 'classroom', x: 754, y: 342, w: 108, h: 72, doorNodeId: `${f}-a4` },
    ]
    : floor === 2
      ? [
        { code: '201', name: 'Математика', isNumberedRoom: true, category: 'classroom', x: 58, y: 342, w: 102, h: 72, doorNodeId: `${f}-a1` },
        { code: '202', name: 'История', isNumberedRoom: true, category: 'classroom', x: 166, y: 342, w: 110, h: 72, doorNodeId: `${f}-a2` },
        { code: '203', name: 'Русский язык', isNumberedRoom: true, category: 'classroom', x: 352, y: 342, w: 104, h: 72, doorNodeId: `${f}-ac` },
        { code: '204', name: 'Информатика', isNumberedRoom: true, category: 'lab', x: 462, y: 342, w: 106, h: 72, doorNodeId: `${f}-ac` },
        { code: '205', name: 'Английский язык', isNumberedRoom: true, category: 'classroom', x: 644, y: 342, w: 104, h: 72, doorNodeId: `${f}-a3` },
        { code: '206', name: 'Библиотека', isNumberedRoom: false, category: 'service', x: 754, y: 342, w: 108, h: 72, doorNodeId: `${f}-a4` },
      ]
      : [
        { code: '301', name: 'Физика', isNumberedRoom: true, category: 'lab', x: 58, y: 342, w: 102, h: 72, doorNodeId: `${f}-a1` },
        { code: '302', name: 'Химия', isNumberedRoom: true, category: 'lab', x: 166, y: 342, w: 110, h: 72, doorNodeId: `${f}-a2` },
        { code: '303', name: 'Биология', isNumberedRoom: true, category: 'classroom', x: 352, y: 342, w: 104, h: 72, doorNodeId: `${f}-ac` },
        { code: '304', name: 'Комп. класс 1', isNumberedRoom: true, category: 'lab', x: 462, y: 342, w: 106, h: 72, doorNodeId: `${f}-ac` },
        { code: '305', name: 'Комп. класс 2', isNumberedRoom: true, category: 'lab', x: 644, y: 342, w: 104, h: 72, doorNodeId: `${f}-a3` },
        { code: '306', name: 'Программирование', isNumberedRoom: true, category: 'lab', x: 754, y: 342, w: 108, h: 72, doorNodeId: `${f}-a4` },
      ];

  const bottomRow: RoomDef[] = floor === 1
    ? [
      // 109 и 108 поменяны местами слева от главного входа; справа от входа — открытый Гардероб на всё крыло
      { code: '107', name: 'Обществознание', isNumberedRoom: true, category: 'classroom', x: 58, y: 456, w: 104, h: 68, doorNodeId: `${f}-a1` },
      { code: '109', name: 'Аудитория 109', isNumberedRoom: false, category: 'classroom', x: 168, y: 456, w: 102, h: 68, doorNodeId: `${f}-a2` },
      { code: '108', name: 'Аудитория 108', isNumberedRoom: false, category: 'classroom', x: 276, y: 456, w: 104, h: 68, doorNodeId: `stairs-1` },
      { id: 'room-entrance', code: 'Вход', name: 'Главный вход и холл', isNumberedRoom: false, category: 'entrance', x: 386, y: 452, w: 148, h: 76, doorNodeId: 'entrance-main' },
      { id: 'room-wardrobe', code: 'Гардероб', name: 'Гардероб', isNumberedRoom: false, category: 'wardrobe', x: 540, y: 456, w: 322, h: 68, doorNodeId: `${f}-a3` },
    ]
    : floor === 2
      ? [
        { code: '207', name: 'Литература', isNumberedRoom: true, category: 'classroom', x: 58, y: 456, w: 126, h: 68, doorNodeId: `${f}-a1` },
        { code: '208', name: 'География', isNumberedRoom: true, category: 'classroom', x: 190, y: 456, w: 126, h: 68, doorNodeId: `${f}-a2` },
        { code: '209', name: 'Экономика', isNumberedRoom: true, category: 'classroom', x: 322, y: 456, w: 134, h: 68, doorNodeId: `${f}-ac` },
        { code: '210', name: 'Преподавательская', isNumberedRoom: false, category: 'admin', x: 462, y: 456, w: 134, h: 68, doorNodeId: `${f}-ac` },
        { code: '211', name: 'Право', isNumberedRoom: true, category: 'classroom', x: 602, y: 456, w: 126, h: 68, doorNodeId: `${f}-a3` },
        { code: '212', name: 'Методический отдел', isNumberedRoom: false, category: 'admin', x: 734, y: 456, w: 128, h: 68, doorNodeId: `${f}-a4` },
      ]
      : [
        { code: '307', name: 'Сети и связь', isNumberedRoom: true, category: 'lab', x: 58, y: 456, w: 126, h: 68, doorNodeId: `${f}-a1` },
        { code: '308', name: 'Базы данных', isNumberedRoom: true, category: 'lab', x: 190, y: 456, w: 126, h: 68, doorNodeId: `${f}-a2` },
        { code: '309', name: 'Веб-разработка', isNumberedRoom: true, category: 'lab', x: 322, y: 456, w: 134, h: 68, doorNodeId: `${f}-ac` },
        { code: '310', name: 'Проектная студия', isNumberedRoom: true, category: 'classroom', x: 462, y: 456, w: 134, h: 68, doorNodeId: `${f}-ac` },
        { code: '311', name: 'Цифровой дизайн', isNumberedRoom: true, category: 'lab', x: 602, y: 456, w: 126, h: 68, doorNodeId: `${f}-a3` },
        { code: '312', name: 'Лаборатория ИТ', isNumberedRoom: true, category: 'lab', x: 734, y: 456, w: 128, h: 68, doorNodeId: `${f}-a4` },
      ];

  const rooms: MapRoom[] = [...topRow, ...bottomRow].map((spec) => ({
    id: spec.id ?? `room-${spec.code}`,
    code: spec.code,
    name: spec.name,
    ...(spec.isNumberedRoom !== undefined ? { isNumberedRoom: spec.isNumberedRoom } : {}),
    floor,
    category: spec.category,
    x: spec.x,
    y: spec.y,
    w: spec.w,
    h: spec.h,
    doorNodeId: spec.doorNodeId,
  }));

  rooms.push(
    {
      id: `stairs-left-room-${floor}`,
      code: `Л${floor}`,
      name: 'Левая лестница',
      floor,
      category: 'stairs',
      x: 282,
      y: 312,
      w: 64,
      h: 102,
      doorNodeId: `stairs-${floor}`,
    },
    {
      id: `stairs-right-room-${floor}`,
      code: `П${floor}`,
      name: 'Правая лестница',
      floor,
      category: 'stairs',
      x: 574,
      y: 312,
      w: 64,
      h: 102,
      doorNodeId: `stairs-right-${floor}`,
    },
  );

  if (floor === 1) {
    nodes.push({ id: 'entrance-main', floor: 1, x: 460, y: 492, label: 'Главный вход · 1 этаж' });
    edges.push({ from: 'f1-ac', to: 'entrance-main', weight: 8, kind: 'walk' });
  }

  return { rooms, nodes, edges };
}

function buildNorthWing(): {
  rooms: MapRoom[];
  nodes: GraphNode[];
  edges: GraphEdge[];
} {
  const nodes: GraphNode[] = [
    // Крытый переход на 1 этаже
    { id: 'bridge-mid', floor: 1, x: 460, y: 274, label: 'Крытый переход (1 этаж)' },
    // Холл перед центральной лестницей северного корпуса
    { id: 'f1-north-hall', floor: 1, x: 460, y: 146, label: 'Холл у лестницы залов, 1 этаж' },
    { id: 'stairs-north-1', floor: 1, x: 460, y: 112, label: 'Лестница к залам · 1 этаж', isStairs: true },
    // Проход к кабинетам 110 и 111
    { id: 'f1-nw-near', floor: 1, x: 356, y: 146 },
    { id: 'f1-nw-far', floor: 1, x: 228, y: 146 },
    // Проход направо в Столовую
    { id: 'f1-canteen-door', floor: 1, x: 560, y: 146 },

    // 2 этаж северного корпуса — Спортзал (слева) и Актовый зал (справа)
    { id: 'stairs-north-2', floor: 2, x: 460, y: 126, label: 'Лестница у залов · 2 этаж', isStairs: true },
    { id: 'f2-gym-door', floor: 2, x: 420, y: 106 },
    { id: 'f2-lockers-door', floor: 2, x: 420, y: 174 },
    { id: 'stairs-north-3', floor: 3, x: 460, y: 126, label: 'Лестница у раздевалки · 3 этаж', isStairs: true },
    { id: 'f3-lockers-door', floor: 3, x: 420, y: 174 },
    { id: 'f2-hall-door', floor: 2, x: 516, y: 126 },
  ];

  const edges: GraphEdge[] = [
    { from: 'f1-ac', to: 'bridge-mid', weight: 15, kind: 'walk' },
    { from: 'bridge-mid', to: 'f1-north-hall', weight: 14, kind: 'walk' },
    { from: 'f1-north-hall', to: 'stairs-north-1', weight: 5, kind: 'walk' },
    { from: 'f1-north-hall', to: 'f1-nw-near', weight: 10, kind: 'walk' },
    { from: 'f1-nw-near', to: 'f1-nw-far', weight: 12, kind: 'walk' },
    { from: 'f1-north-hall', to: 'f1-canteen-door', weight: 10, kind: 'walk' },

    { from: 'stairs-north-1', to: 'stairs-north-2', weight: 16, kind: 'stairs' },
    { from: 'stairs-north-2', to: 'stairs-north-3', weight: 16, kind: 'stairs' },
    { from: 'stairs-north-2', to: 'f2-lockers-door', weight: 7, kind: 'walk' },
    { from: 'stairs-north-3', to: 'f3-lockers-door', weight: 7, kind: 'walk' },
    { from: 'stairs-north-2', to: 'f2-gym-door', weight: 7, kind: 'walk' },
    { from: 'stairs-north-2', to: 'f2-hall-door', weight: 7, kind: 'walk' },
  ];

  const rooms: MapRoom[] = [
    // 1 этаж северного корпуса:
    { id: 'room-110', code: '110', name: 'Аудитория 110', isNumberedRoom: false, category: 'classroom', floor: 1, x: 148, y: 164, w: 130, h: 52, doorNodeId: 'f1-nw-far' },
    { id: 'room-111', code: '111', name: 'Аудитория 111', isNumberedRoom: false, category: 'classroom', floor: 1, x: 284, y: 164, w: 132, h: 52, doorNodeId: 'f1-nw-near' },

    // Центральная лестница северного корпуса
    { id: 'stairs-north-room-1', code: 'ЛС1', name: 'Лестница к залам', category: 'stairs', floor: 1, x: 424, y: 56, w: 72, h: 76, doorNodeId: 'stairs-north-1' },

    // СПРАВА — большая Столовая!
    { id: 'room-canteen', code: 'Столовая', name: 'Столовая', isNumberedRoom: false, category: 'canteen', floor: 1, x: 504, y: 56, w: 268, h: 160, doorNodeId: 'f1-canteen-door' },

    // 2 этаж северного корпуса — Спортзал (слева) и Актовый зал (справа, над столовой)
    { id: 'room-gym', code: 'Спортзал', name: 'Спортивный зал', isNumberedRoom: false, category: 'hall', floor: 2, x: 148, y: 56, w: 268, h: 86, doorNodeId: 'f2-gym-door' },
    { id: 'room-lockers', code: 'Раздевалки', name: 'Раздевалки спортзала', category: 'lockers', floor: 2, x: 148, y: 148, w: 268, h: 52, doorNodeId: 'f2-lockers-door' },
    { id: 'stairs-north-room-2', code: 'ЛС2', name: 'Лестница залов', category: 'stairs', floor: 2, x: 424, y: 56, w: 72, h: 144, doorNodeId: 'stairs-north-2' },
    { id: 'room-hall', code: 'Актовый', name: 'Актовый зал', label: 'Актовый зал', isNumberedRoom: false, category: 'hall', floor: 2, x: 504, y: 56, w: 268, h: 144, doorNodeId: 'f2-hall-door' },

    // 3 этаж северного корпуса
    { id: 'room-womens-lockers', code: 'Женская раздевалка', name: 'Женская раздевалка', category: 'lockers', floor: 3, x: 148, y: 148, w: 268, h: 52, doorNodeId: 'f3-lockers-door' },
    { id: 'stairs-north-room-3', code: 'ЛС3', name: 'Лестница у раздевалки', category: 'stairs', floor: 3, x: 424, y: 56, w: 72, h: 144, doorNodeId: 'stairs-north-3' },
    { id: 'void-gym-3', code: 'Второй свет', name: 'Над спортзалом', category: 'void', floor: 3, x: 148, y: 56, w: 268, h: 86, doorNodeId: 'stairs-north-3' },
    { id: 'void-hall-3', code: 'Второй свет', name: 'Над актовым залом', category: 'void', floor: 3, x: 504, y: 56, w: 268, h: 144, doorNodeId: 'stairs-north-3' },
  ];

  return { rooms, nodes, edges };
}

const f1 = buildAcademicWing(1);
const f2 = buildAcademicWing(2);
const f3 = buildAcademicWing(3);
const north = buildNorthWing();

const floors: FloorPlan[] = [
  {
    floor: 1,
    title: '1 этаж',
    blurb: 'Вход, гардероб, столовая',
    wings: [
      { x: 136, y: 44, w: 648, h: 184, label: 'Столовая · 110–111' },
      { x: 430, y: 224, w: 60, h: 108, label: 'Переход' },
      { x: 46, y: 328, w: 828, h: 208, label: 'Главный учебный корпус' },
    ],
    corridors: [
      { x: 58, y: 416, w: 804, h: 36 },
      { x: 440, y: 132, w: 40, h: 302 },
      { x: 148, y: 132, w: 356, h: 28 },
    ],
  },
  {
    floor: 2,
    title: '2 этаж',
    blurb: 'Спортзал, раздевалки, актовый зал, библиотека',
    wings: [
      { x: 136, y: 44, w: 648, h: 168, label: 'Спортзал, раздевалки и актовый зал' },
      { x: 46, y: 328, w: 828, h: 208, label: 'Главный учебный корпус' },
    ],
    corridors: [
      { x: 58, y: 416, w: 804, h: 36 },
    ],
  },
  {
    floor: 3,
    title: '3 этаж',
    blurb: 'Женская раздевалка, лаборатории и компьютерные классы',
    wings: [
      { x: 136, y: 44, w: 648, h: 168, label: 'Женская раздевалка и второй свет залов' },
      { x: 46, y: 328, w: 828, h: 208, label: 'Главный учебный корпус' },
    ],
    corridors: [
      { x: 58, y: 416, w: 804, h: 36 },
    ],
  },
];

export const COLLEGE_BUILDING: BuildingMap = {
  name: 'Колледж «Царицыно»',
  address: 'ул. Домодедовская, д. 24, корп. 7',
  viewBox: { width: 920, height: 580 },
  floors,
  rooms: [...f1.rooms, ...f2.rooms, ...f3.rooms, ...north.rooms],
  nodes: [...f1.nodes, ...f2.nodes, ...f3.nodes, ...north.nodes],
  edges: [
    ...f1.edges,
    ...f2.edges,
    ...f3.edges,
    ...north.edges,
    { from: 'stairs-1', to: 'stairs-2', weight: 16, kind: 'stairs' },
    { from: 'stairs-2', to: 'stairs-3', weight: 16, kind: 'stairs' },
    { from: 'stairs-right-1', to: 'stairs-right-2', weight: 16, kind: 'stairs' },
    { from: 'stairs-right-2', to: 'stairs-right-3', weight: 16, kind: 'stairs' },
  ],
};

export const QR_TEST_POINTS = COLLEGE_BUILDING.nodes.filter((node) => node.isQrPoint);
