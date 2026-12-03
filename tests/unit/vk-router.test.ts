import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('vk_router_registers_a_user_and_accepts_only_an_available_group', () => {
  const script = `
    import { existsSync } from 'node:fs';

    if (!existsSync('./src/platform/vk/router.ts')) {
      console.log(JSON.stringify({ available: false }));
    } else {
      const { handleMessage } = await import('./src/platform/vk/router.ts');
      const users = new Map();
      const calls = [];
      const dependencies = {
        users: {
          async getOrCreateUser(vkId) {
            if (!users.has(vkId)) users.set(vkId, { id: 'user-1', vkId, groupCode: null, changeNotifications: false });
            return users.get(vkId);
          },
          async setUserGroup(vkId, groupCode) {
            const current = users.get(vkId);
            const changed = { ...current, groupCode, changeNotifications: current.groupCode === null ? true : current.changeNotifications };
            users.set(vkId, changed);
            calls.push(groupCode);
            return changed;
          },
        },
        async listAvailableGroups() { return ['26ПКД-02']; },
      };
      const greeting = await handleMessage('123456789', 'Привет', dependencies);
      const rejected = await handleMessage('123456789', 'группа НЕИЗВЕСТНАЯ', dependencies);
      const selected = await handleMessage('123456789', 'группа 26ПКД-02', dependencies);
      console.log(JSON.stringify({ asksForGroup: greeting.includes('26ПКД-02'), rejectsUnknown: rejected.includes('не найден'), selected: selected.includes('26ПКД-02 выбрана'), calls, subscribed: users.get('123456789').changeNotifications }));
    }
  `;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx/esm', '--input-type=module', '-e', script],
    { cwd: process.cwd(), encoding: 'utf8' },
  );

  expect(result.status, result.stderr).toBe(0);
  expect(JSON.parse(result.stdout)).toEqual({
    asksForGroup: true,
    rejectsUnknown: true,
    selected: true,
    calls: ['26ПКД-02'],
    subscribed: true,
  });
});
