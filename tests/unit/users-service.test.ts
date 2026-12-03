import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('user_service_keeps_the_same_profile_across_restarts_and_updates_group', () => {
  const script = `
    import { existsSync } from 'node:fs';

    if (!existsSync('./src/modules/users/service.ts')) {
      console.log(JSON.stringify({ available: false }));
    } else {
      const { createUserService } = await import('./src/modules/users/service.ts');
      const users = new Map();
      const groups = new Set(['26ПКД-02', '26ПКД-03']);
      const repository = {
        async getOrCreateUser(vkId) {
          if (!users.has(vkId)) users.set(vkId, { id: 'user-1', vkId, groupCode: null, changeNotifications: false });
          return users.get(vkId);
        },
        async setUserGroup(vkId, groupCode) {
          if (!groups.has(groupCode)) throw new Error('Group is not available');
          const current = await this.getOrCreateUser(vkId);
          const next = { ...current, groupCode, changeNotifications: current.groupCode === null ? true : current.changeNotifications };
          users.set(vkId, next);
          return next;
        },
        async setChangeNotifications(vkId, enabled) {
          const current = await this.getOrCreateUser(vkId);
          users.set(vkId, { ...current, changeNotifications: enabled });
        },
      };
      const firstRun = createUserService(repository);
      const first = await firstRun.getOrCreateUser('123456789');
      const selected = await firstRun.setUserGroup('123456789', '26ПКД-02');
      await firstRun.setChangeNotifications('123456789', false);
      const nextRun = createUserService(repository);
      const restored = await nextRun.getOrCreateUser('123456789');
      const changed = await nextRun.setUserGroup('123456789', '26ПКД-03');
      console.log(JSON.stringify({ sameId: first.id === restored.id, firstChoiceSubscribes: selected.changeNotifications, preferenceSurvives: restored.changeNotifications === false, changedGroup: changed.groupCode }));
    }
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    sameId: true,
    firstChoiceSubscribes: true,
    preferenceSurvives: true,
    changedGroup: '26ПКД-03',
  });
});
