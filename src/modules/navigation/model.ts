export type FloorNumber = 1 | 2 | 3;

export type RoomCategory =
  | 'classroom'
  | 'lab'
  | 'admin'
  | 'stairs'
  | 'entrance'
  | 'wardrobe'
  | 'canteen'
  | 'lockers'
  | 'service'
  | 'hall'
  | 'void';

export type MapRoom = {
  id: string;
  /** Код для поиска (например "110", "204", "Гардероб", "Столовая") */
  code: string;
  /** Человекочитаемое название */
  name: string;
  /** Является ли номерным учебным кабинетом (чтобы не писать «Кабинет Гардероб») */
  isNumberedRoom?: boolean;
  /** Короткая подпись на карте, если она отличается от кода */
  label?: string;
  floor: FloorNumber;
  category: RoomCategory;
  /** Rectangle on the 920x580 architectural canvas */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Graph node ID located at the doorway of this room */
  doorNodeId: string;
};

export type GraphNode = {
  id: string;
  floor: FloorNumber;
  x: number;
  y: number;
  label?: string;
  isQrPoint?: boolean;
  qrTitle?: string;
  isStairs?: boolean;
};

export type GraphEdge = {
  from: string;
  to: string;
  /** Distance in meters */
  weight: number;
  kind: 'walk' | 'stairs';
};

export type FloorPlan = {
  floor: FloorNumber;
  title: string;
  /** Что находится на этаже — подпись в меню карт */
  blurb: string;
  wings: Array<{ x: number; y: number; w: number; h: number; label?: string }>;
  corridors: Array<{ x: number; y: number; w: number; h: number }>;
};

export type BuildingMap = {
  name: string;
  address: string;
  viewBox: { width: number; height: number };
  floors: FloorPlan[];
  rooms: MapRoom[];
  nodes: GraphNode[];
  edges: GraphEdge[];
};

export type RouteSegment = {
  floor: FloorNumber;
  points: Array<{ x: number; y: number; nodeId: string }>;
};

export type RouteStep = {
  floor: FloorNumber;
  kind: 'start' | 'walk' | 'turn' | 'stairs' | 'arrive';
  /** Направление для иконки в интерфейсе */
  dir?: 'here' | 'left' | 'right' | 'forward' | 'up' | 'down' | 'bridge' | 'arrive';
  text: string;
};

export type NavigationRoute = {
  fromId: string;
  fromLabel: string;
  toRoom: MapRoom;
  distanceMeters: number;
  estimatedSeconds: number;
  floorsInvolved: FloorNumber[];
  segments: RouteSegment[];
  steps: RouteStep[];
};
