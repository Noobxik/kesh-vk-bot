import Fastify from 'fastify';
import { expect, it } from 'vitest';
import { COLLEGE_BUILDING, QR_TEST_POINTS } from '../../src/modules/navigation/building.js';
import { findRoom, findRoute, formatRoomTitle } from '../../src/modules/navigation/pathfinder.js';
import { generateQrMatrix, renderQrSvg } from '../../src/modules/navigation/qr.js';
import { registerMap } from '../../src/platform/map.js';
import { handleMessage } from '../../src/platform/vk/router.js';

it('finds_rooms_across_all_three_floors_by_code_or_name', () => {
  expect(findRoom('Гардероб')?.floor).toBe(1);
  expect(findRoom('Столовая')?.x).toBeGreaterThan(findRoom('Раздевалки')!.x);
  expect(findRoom('110')?.floor).toBe(1);
  expect(findRoom('111')?.floor).toBe(1);
  expect(findRoom('109')!.x).toBeLessThan(findRoom('108')!.x);
  expect(formatRoomTitle(findRoom('Гардероб')!)).toBe('Гардероб');
  expect(formatRoomTitle(findRoom('108')!)).toBe('108');
  expect(findRoom('Мастерская')).toBeNull();
  expect(findRoom('Медкабинет')).toBeNull();
  expect(findRoom('каб. 204')?.floor).toBe(2);
  expect(findRoom('309')?.floor).toBe(3);
  expect(findRoom('Библиотека')?.code).toBe('206');
  expect(QR_TEST_POINTS.map((p) => p.id)).toEqual(['stairs-1', 'stairs-2', 'stairs-3']);
});

it('builds_multi_floor_route_with_stairs_step_and_segments', () => {
  const route = findRoute('stairs-1', '304');
  expect(route).not.toBeNull();
  expect(route!.floorsInvolved).toEqual([1, 2, 3]);
  expect(route!.steps.some((step) => step.kind === 'stairs' && step.text.includes('3 этаж'))).toBe(true);
  expect(route!.segments[route!.segments.length - 1]?.floor).toBe(3);
  expect(route!.distanceMeters).toBeGreaterThan(20);
});

it('routes_from_academic_3rd_floor_to_gym_via_1st_floor_bridge', () => {
  const route = findRoute('stairs-3', 'Спортзал');
  expect(route).not.toBeNull();
  expect(route!.segments.map((segment) => segment.floor)).toEqual([3, 1, 2]);
  expect(route!.steps.some((step) => step.text.includes('переход'))).toBe(true);
  expect(route!.toRoom.floor).toBe(2);
  expect(findRoom('Второй свет')).toBeNull();
});

it('generates_valid_qr_matrix_and_svg_for_floor_urls', () => {
  const url = 'https://cash.nubuko.ru/map?from=stairs-2';
  const matrix = generateQrMatrix(url);
  expect(matrix.length).toBeGreaterThanOrEqual(29);
  expect(matrix.every((row) => row.length === matrix.length)).toBe(true);
  // Finder pattern top-left corner is always dark
  expect(matrix[0]?.[0]).toBe(true);
  expect(matrix[1]?.[1]).toBe(false);
  expect(matrix[2]?.[2]).toBe(true);

  const svg = renderQrSvg(url);
  expect(svg.startsWith('<svg ')).toBe(true);
  expect(svg).toContain('<path d="M');
});

it('serves_map_qr_and_route_api_endpoints', async () => {
  const app = Fastify();
  registerMap(app, 'https://cash.nubuko.ru');
  try {
    const page = await app.inject({ url: '/map' });
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('Колледж «Царицыно»');

    const qrPage = await app.inject({ url: '/map/qr' });
    expect(qrPage.statusCode).toBe(200);
    expect(qrPage.body).toContain('stairs-1');
    expect(qrPage.body).toContain('stairs-2');
    expect(qrPage.body).toContain('stairs-3');

    const building = await app.inject({ url: '/api/map/building' });
    expect(building.statusCode).toBe(200);
    expect(building.json().rooms.length).toBe(COLLEGE_BUILDING.rooms.length);

    const route = await app.inject({ url: '/api/map/route?from=stairs-1&to=204' });
    expect(route.statusCode).toBe(200);
    expect(route.json().toRoom.code).toBe('204');

    const svg = await app.inject({ url: '/api/map/qr/stairs-1.svg' });
    expect(svg.statusCode).toBe(200);
    expect(svg.headers['content-type']).toContain('image/svg+xml');
  } finally {
    await app.close();
  }
});

it('vk_router_answers_map_and_room_navigation_queries', async () => {
  const deps = {
    users: {
      async getOrCreateUser(vkId: string) { return { id: 'u1', vkId, groupCode: 'G-01', changeNotifications: true }; },
      async setUserGroup() { throw new Error('not expected'); },
    },
    listAvailableGroups: async () => ['G-01'],
    publicBaseUrl: 'https://cash.nubuko.ru',
  };
  const mapReply = await handleMessage('123', 'карта', deps);
  expect(mapReply).toContain('https://cash.nubuko.ru/map');

  const roomReply = await handleMessage('123', 'каб 204', deps);
  expect(roomReply).toContain('204');
  expect(roomReply).toContain('https://cash.nubuko.ru/map?to=204');
});

it('routes to the sports changing rooms via the north stairs on the correct floor', () => {
  expect(COLLEGE_BUILDING.rooms.filter(r => r.category === 'lockers').map(r => r.floor)).toEqual([2, 3]);
  for (const [name, floor] of [['Раздевалки', 2], ['Женская раздевалка', 3]] as const) {
    const room = findRoom(name)!;
    expect(room.floor).toBe(floor);
    expect(room.category).toBe('lockers');
    expect(room.x + room.w).toBeLessThan(424);
    const route = findRoute('stairs-' + floor, name)!;
    expect(route.segments.map(s => s.floor)).toEqual([floor, 1, floor]);
    const arrival = route.segments.at(-1)!;
    expect(arrival.points[0]?.nodeId).toBe('stairs-north-' + floor);
    expect(arrival.points.at(-1)).toMatchObject({ nodeId: room.id, x: room.x + room.w });
    expect(findRoute('entrance-main', name)?.steps.some(step => step.text.includes('переход'))).toBe(true);
    expect(findRoute('stairs-north-' + floor, name)?.segments).toHaveLength(1);
  }
  expect(findRoom('Раздевалка')?.floor).toBe(2);
  expect(findRoom('женские раздевалки')?.floor).toBe(3);
  expect(findRoom('Спортзал')?.floor).toBe(2);
  expect(findRoom('Гардероб')?.floor).toBe(1);
});
