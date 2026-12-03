import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('health_endpoint_returns_ok_without_contacting_vk', () => {
  const script = `
    import { existsSync } from 'node:fs';

    if (!existsSync('./src/main.ts')) {
      console.log(JSON.stringify({ statusCode: 0, body: null }));
    } else {
      const [{ loadConfig }, { buildApp }] = await Promise.all([
        import('./src/config/env.ts'),
        import('./src/main.ts'),
      ]);
      const app = buildApp(loadConfig({ DATABASE_URL: 'postgresql://kesh:kesh@localhost:5432/kesh' }));
      const response = await app.inject({ method: 'GET', url: '/health' });
      console.log(JSON.stringify({ statusCode: response.statusCode, body: response.json() }));
      await app.close();
    }
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({ statusCode: 200, body: { status: 'ok' } });
});
