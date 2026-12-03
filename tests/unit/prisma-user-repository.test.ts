import { spawnSync } from 'node:child_process';
import { it, expect } from 'vitest';

it('prisma_user_repository_subscribes_on_first_group_choice_and_preserves_later_opt_out', () => {
  const script = `
    import { existsSync } from 'node:fs';

    if (!existsSync('./src/modules/users/prisma-repository.ts')) {
      console.log(JSON.stringify({ available: false }));
    } else {
      const { PrismaUserRepository } = await import('./src/modules/users/prisma-repository.ts');
      const records = new Map();
      const groups = new Map([
        ['26ПКД-02', { id: 'group-1', code: '26ПКД-02', active: true }],
        ['26ПКД-03', { id: 'group-2', code: '26ПКД-03', active: true }],
      ]);
      const tx = {
        group: { async findUnique({ where }) { return groups.get(where.code) ?? null; } },
        user: {
          async upsert({ where, create }) {
            const key = String(where.vkId);
            if (!records.has(key)) records.set(key, { id: 'user-1', vkId: where.vkId, groupId: null, group: null, settings: { changeNotifications: create.settings.create.changeNotifications } });
            return records.get(key);
          },
          async update({ where, data }) {
            const record = records.get(String(where.vkId));
            if (data.group) {
              const group = [...groups.values()].find((candidate) => candidate.id === data.group.connect.id);
              record.groupId = group.id;
              record.group = { code: group.code };
            }
            if (data.settings?.update) record.settings.changeNotifications = data.settings.update.changeNotifications;
            if (data.settings?.upsert) record.settings.changeNotifications = data.settings.upsert.update.changeNotifications;
            return record;
          },
          async findUnique({ where }) { return records.get(String(where.vkId)) ?? null; },
        },
      };
      const repository = new PrismaUserRepository({ ...tx, async $transaction(callback) { return callback(tx); } });
      const first = await repository.getOrCreateUser('123456789');
      const selected = await repository.setUserGroup('123456789', '26ПКД-02');
      await repository.setChangeNotifications('123456789', false);
      const changed = await repository.setUserGroup('123456789', '26ПКД-03');
      console.log(JSON.stringify({ sameId: first.id === changed.id, firstChoiceSubscribes: selected.changeNotifications, optOutPreserved: !changed.changeNotifications, finalGroup: changed.groupCode }));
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
    optOutPreserved: true,
    finalGroup: '26ПКД-03',
  });
});
