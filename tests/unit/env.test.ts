import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('config_uses_moscow_default_and_rejects_missing_database_url', () => {
  const script = `
    import { existsSync } from 'node:fs';

    if (!existsSync('./src/config/env.ts')) {
      console.log(JSON.stringify({ timeZone: null, missingDatabaseError: 'loadConfig unavailable' }));
    } else {
    const { loadConfig } = await import('./src/config/env.ts');

    const withDatabase = loadConfig({ DATABASE_URL: 'postgresql://kesh:kesh@localhost:5432/kesh' });
    let missingDatabaseError = '';
    try {
      loadConfig({});
    } catch (error) {
      missingDatabaseError = error instanceof Error ? error.message : String(error);
    }
    console.log(JSON.stringify({ timeZone: withDatabase.collegeTimeZone, missingDatabaseError }));
    }
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    timeZone: 'Europe/Moscow',
    missingDatabaseError: expect.stringMatching(/DATABASE_URL/),
  });
});
