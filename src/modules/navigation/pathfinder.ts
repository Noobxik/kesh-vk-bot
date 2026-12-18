import { COLLEGE_BUILDING } from './building.js';
import type { BuildingMap, GraphEdge, GraphNode, MapRoom, NavigationRoute, RouteSegment, RouteStep } from './model.js';

export function formatRoomTitle(room: MapRoom): string {
  if (room.code === room.name) return room.name;
  if (/^\d+$/.test(room.code)) {
    if (room.name.endsWith(room.code)) return room.code;
    return room.isNumberedRoom ? `${room.code} · ${room.name}` : `${room.code} (${room.name})`;
  }
  return room.name;
}

export function findRoom(query: string, building: BuildingMap = COLLEGE_BUILDING): MapRoom | null {
  const normalized = query.trim().toLocaleLowerCase('ru-RU').replace(/^(?:каб\.?|кабинет|ауд\.?|аудитория)\s*/u, '');
  if (!normalized) return null;

  const searchable = building.rooms.filter((room) => room.category !== 'stairs' && room.category !== 'void');

  const byId = searchable.find((room) => room.id.toLocaleLowerCase('ru-RU') === normalized);
  if (byId) return byId;

  const byCode = searchable.find((room) => room.code.toLocaleLowerCase('ru-RU') === normalized);
  if (byCode) return byCode;

  if (/^женск(?:ая|ие) раздевалк[аи]$/.test(normalized)) {
    return searchable.find((room) => room.id === 'room-womens-lockers') ?? null;
  }
  if (normalized === 'раздевалка') return searchable.find((room) => room.id === 'room-lockers') ?? null;

  const byExactName = searchable.find((room) => room.name.toLocaleLowerCase('ru-RU') === normalized);
  if (byExactName) return byExactName;

  return searchable.find(
    (room) => room.code.toLocaleLowerCase('ru-RU').includes(normalized)
      || room.name.toLocaleLowerCase('ru-RU').includes(normalized),
  ) ?? null;
}

export function findRoute(
  fromNodeId: string,
  toQuery: string,
  building: BuildingMap = COLLEGE_BUILDING,
): NavigationRoute | null {
  const nodeById = new Map<string, GraphNode>(building.nodes.map((node) => [node.id, node]));
  const startNode = nodeById.get(fromNodeId) ?? nodeById.get(findRoom(fromNodeId, building)?.doorNodeId ?? '');
  const targetRoom = building.rooms.find((room) => room.category === 'stairs' && room.id === toQuery)
    ?? findRoom(toQuery, building);
  if (!startNode || !targetRoom) return null;

  const goalNode = nodeById.get(targetRoom.doorNodeId);
  if (!goalNode) return null;

  const adjacency = new Map<string, Array<{ next: string; edge: GraphEdge }>>();
  for (const edge of building.edges) {
    const forward = adjacency.get(edge.from) ?? [];
    forward.push({ next: edge.to, edge });
    adjacency.set(edge.from, forward);

    const backward = adjacency.get(edge.to) ?? [];
    backward.push({ next: edge.from, edge });
    adjacency.set(edge.to, backward);
  }

  const dist = new Map<string, number>([[startNode.id, 0]]);
  const prev = new Map<string, string>();
  const unvisited = new Set<string>(building.nodes.map((node) => node.id));

  while (unvisited.size > 0) {
    let current: string | null = null;
    let best = Infinity;
    for (const candidate of unvisited) {
      const value = dist.get(candidate) ?? Infinity;
      if (value < best) {
        best = value;
        current = candidate;
      }
    }
    if (!current || best === Infinity) break;
    if (current === goalNode.id) break;
    unvisited.delete(current);

    for (const { next, edge } of adjacency.get(current) ?? []) {
      if (!unvisited.has(next)) continue;
      const candidateDist = best + edge.weight;
      if (candidateDist < (dist.get(next) ?? Infinity)) {
        dist.set(next, candidateDist);
        prev.set(next, current);
      }
    }
  }

  const totalDistance = dist.get(goalNode.id);
  if (totalDistance === undefined) return null;

  const pathNodes: GraphNode[] = [];
  let cursor: string | undefined = goalNode.id;
  while (cursor) {
    const node = nodeById.get(cursor);
    if (node) pathNodes.push(node);
    cursor = prev.get(cursor);
  }
  pathNodes.reverse();

  const segments = buildSegments(pathNodes, targetRoom);
  const floorsInvolved = [...new Set(pathNodes.map((node) => node.floor))];
  const steps = buildSteps(pathNodes, startNode, targetRoom);

  return {
    fromId: startNode.id,
    fromLabel: startNode.qrTitle ?? startNode.label ?? `${startNode.floor} этаж`,
    toRoom: targetRoom,
    distanceMeters: Math.max(5, Math.round(totalDistance)),
    estimatedSeconds: Math.max(15, Math.round(totalDistance / 1.15)),
    floorsInvolved,
    segments,
    steps,
  };
}

function buildSegments(pathNodes: GraphNode[], targetRoom: MapRoom): RouteSegment[] {
  const segments: RouteSegment[] = [];
  for (const node of pathNodes) {
    const last = segments[segments.length - 1];
    if (last && last.floor === node.floor) {
      last.points.push({ x: node.x, y: node.y, nodeId: node.id });
    } else {
      segments.push({ floor: node.floor, points: [{ x: node.x, y: node.y, nodeId: node.id }] });
    }
  }

  const lastSegment = segments[segments.length - 1];
  if (lastSegment && targetRoom.category !== 'stairs' && lastSegment.floor === targetRoom.floor) {
    const prevPt = lastSegment.points[lastSegment.points.length - 1];
    const centerX = targetRoom.x + targetRoom.w / 2;
    const centerY = targetRoom.y + targetRoom.h / 2;
    if (targetRoom.category === 'hall' || targetRoom.category === 'canteen' || targetRoom.category === 'lockers') {
      const doorX = targetRoom.x + targetRoom.w < 460 ? targetRoom.x + targetRoom.w : targetRoom.x;
      lastSegment.points.push({ x: doorX, y: prevPt?.y ?? centerY, nodeId: targetRoom.id });
    } else {
      const doorX = Math.max(targetRoom.x + 18, Math.min(targetRoom.x + targetRoom.w - 18, prevPt?.x ?? centerX));
      const doorY = prevPt && prevPt.y > centerY ? targetRoom.y + targetRoom.h : targetRoom.y;
      lastSegment.points.push({ x: doorX, y: doorY, nodeId: targetRoom.id });
    }
  }
  return segments.filter((seg, index) => seg.points.length > 1 || index === 0 || index === segments.length - 1);
}

function buildSteps(pathNodes: GraphNode[], startNode: GraphNode, targetRoom: MapRoom): RouteStep[] {
  const steps: RouteStep[] = [
    {
      floor: startNode.floor,
      kind: 'start',
      dir: 'here',
      text: `Ты здесь: ${startNode.qrTitle ?? startNode.label ?? `${startNode.floor} этаж`}`,
    },
  ];

  let i = 0;
  while (i < pathNodes.length - 1) {
    const current = pathNodes[i]!;
    const next = pathNodes[i + 1]!;

    if (current.floor !== next.floor) {
      let j = i + 1;
      while (j + 1 < pathNodes.length && pathNodes[j]!.floor !== pathNodes[j + 1]!.floor) {
        j++;
      }
      const targetFloor = pathNodes[j]!.floor;
      const up = targetFloor > current.floor;
      const stairName = current.id.startsWith('stairs-north')
        ? 'по лестнице к залам'
        : current.id.startsWith('stairs-right')
          ? 'по правой лестнице'
          : 'по левой лестнице';
      steps.push({
        floor: targetFloor,
        kind: 'stairs',
        dir: up ? 'up' : 'down',
        text: `${up ? 'Вверх' : 'Вниз'} ${stairName} на ${targetFloor} этаж`,
      });
      i = j;
      continue;
    }

    if (next.id === 'bridge-mid' || current.id === 'bridge-mid') {
      let j = i + 1;
      while (j < pathNodes.length - 1 && pathNodes[j]!.id === 'bridge-mid') {
        j++;
      }
      const dest = pathNodes[j]!;
      steps.push({
        floor: 1,
        kind: 'walk',
        dir: 'bridge',
        text: dest.y < current.y ? 'Через переход в северный корпус' : 'Через переход в главный корпус',
      });
      i = j;
      continue;
    }

    let j = i + 1;
    while (
      j + 1 < pathNodes.length
      && pathNodes[j]!.floor === pathNodes[j + 1]!.floor
      && pathNodes[j + 1]!.id !== 'bridge-mid'
    ) {
      j++;
    }
    const move = pathNodes[j]!.id.endsWith('-lockers-door')
      ? { dir: 'left' as const, text: 'У лестницы налево, в сторону спортзала' }
      : describeMove(current, pathNodes[j]!);
    if (move) steps.push({ floor: current.floor, kind: 'walk', dir: move.dir, text: move.text });
    i = j;
  }

  steps.push({
    floor: targetRoom.floor,
    kind: 'arrive',
    dir: 'arrive',
    text: `Пришли: ${formatRoomTitle(targetRoom)}`,
  });

  return steps;
}

function describeMove(from: GraphNode, to: GraphNode): { text: string; dir: 'left' | 'right' | 'forward' } | null {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return null;
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx > 0
      ? { text: 'Направо по коридору', dir: 'right' }
      : { text: 'Налево по коридору', dir: 'left' };
  }
  return dy < 0
    ? { text: 'Прямо до конца', dir: 'forward' }
    : { text: 'Прямо к выходу', dir: 'forward' };
}
