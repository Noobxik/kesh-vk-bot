import type { FastifyInstance } from 'fastify';
import { COLLEGE_BUILDING, QR_TEST_POINTS } from '../modules/navigation/building.js';
import { findRoute } from '../modules/navigation/pathfinder.js';
import { renderQrSvg } from '../modules/navigation/qr.js';
import { MAP_PAGE } from './map-page.js';
import { renderQrTestPage } from './map-qr-page.js';

export function registerMap(app: FastifyInstance, publicBaseUrl: string): void {
  const baseUrl = publicBaseUrl.replace(/\/+$/, '');

  app.get('/map', async (_request, reply) => reply.type('text/html; charset=utf-8').send(MAP_PAGE));

  app.get('/map/qr', async (_request, reply) => reply.type('text/html; charset=utf-8').send(renderQrTestPage(baseUrl)));

  app.get('/api/map/building', async () => COLLEGE_BUILDING);

  app.get<{ Querystring: { from?: string; to?: string } }>('/api/map/route', async (request, reply) => {
    const from = request.query.from?.trim() || 'stairs-1';
    const to = request.query.to?.trim() || '';
    if (!to) return reply.code(400).send({ error: 'Укажите номер или название кабинета.' });
    const route = findRoute(from, to);
    if (!route) return reply.code(404).send({ error: 'Кабинет или точка старта не найдены.' });
    return route;
  });

  app.get<{ Params: { pointId: string } }>('/api/map/qr/:pointId.svg', async (request, reply) => {
    const point = QR_TEST_POINTS.find((node) => node.id === request.params.pointId);
    if (!point) return reply.code(404).send({ error: 'Точка QR не найдена.' });
    const url = `${baseUrl}/map?from=${encodeURIComponent(point.id)}`;
    return reply
      .type('image/svg+xml; charset=utf-8')
      .header('Cache-Control', 'public, max-age=3600')
      .send(renderQrSvg(url));
  });
}
