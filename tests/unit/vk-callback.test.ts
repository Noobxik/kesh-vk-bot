import { it, expect } from 'vitest';

const callbackConfig = { groupId: 123, secret: 'test-secret', confirmationToken: 'confirm-value' };

it('callback_confirms_and_rejects_wrong_secret_or_group', async () => {
  const { createCallbackHandler } = await import('../../src/platform/vk/callback.js');
  const queue = { async enqueue() {} };
  const handler = createCallbackHandler(callbackConfig, queue);

  expect(await handler({ type: 'confirmation', group_id: 123, secret: 'test-secret' }))
    .toEqual({ statusCode: 200, body: 'confirm-value' });
  expect(await handler({ type: 'confirmation', group_id: 123, secret: 'wrong' }))
    .toEqual({ statusCode: 403, body: 'forbidden' });
  expect(await handler({ type: 'message_new', group_id: 999, secret: 'test-secret' }))
    .toEqual({ statusCode: 403, body: 'forbidden' });
  expect(await handler({ type: 'message_new', group_id: 123, secret: 'wrong' }))
    .toEqual({ statusCode: 403, body: 'forbidden' });
});

it('duplicate_vk_event_has_one_effect', async () => {
  const { createCallbackHandler } = await import('../../src/platform/vk/callback.js');
  const stored = new Set<string>();
  let created = 0;
  const handler = createCallbackHandler(callbackConfig, {
    async enqueue(event) {
      if (stored.has(event.eventId)) return;
      stored.add(event.eventId);
      created++;
    },
  });
  const event = {
    type: 'message_new',
    group_id: 123,
    secret: 'test-secret',
    event_id: 'evt-1',
    object: { message: { from_id: 456, text: 'начать' } },
  };

  expect(await handler(event)).toEqual({ statusCode: 200, body: 'ok' });
  expect(await handler(event)).toEqual({ statusCode: 200, body: 'ok' });
  expect(created).toBe(1);
});

it('callback_does_not_acknowledge_when_queue_persistence_fails', async () => {
  const { createCallbackHandler } = await import('../../src/platform/vk/callback.js');
  const handler = createCallbackHandler(callbackConfig, {
    async enqueue() { throw new Error('database unavailable'); },
  });
  const result = await handler({
    type: 'message_new',
    group_id: 123,
    secret: 'test-secret',
    event_id: 'evt-2',
    object: { message: { from_id: 456, text: 'начать' } },
  });
  expect(result.statusCode).toBe(503);
});

it('vk_reply_uses_stable_random_id_and_marks_permanent_send_errors', async () => {
  const { createVkClient, VkApiError } = await import('../../src/platform/vk/client.js');
  let requestedUrl = '';
  let body = new URLSearchParams();
  const client = createVkClient({
    accessToken: 'test-token',
    groupId: 123,
    apiVersion: '5.199',
    fetcher: async (url, init) => {
      requestedUrl = String(url);
      body = init?.body as URLSearchParams;
      return new Response(JSON.stringify({ response: 1 }), { status: 200 });
    },
  });
  await client.sendMessage('456', 'Ответ', 987654);
  expect(requestedUrl).toBe('https://api.vk.ru/method/messages.send');
  expect(body.get('random_id')).toBe('987654');
  expect(body.get('group_id')).toBe('123');
  expect(body.get('user_id')).toBe('456');

  const denied = createVkClient({
    accessToken: 'test-token',
    groupId: 123,
    apiVersion: '5.199',
    fetcher: async () => new Response(JSON.stringify({ error: { error_code: 901, error_msg: 'permission denied' } }), { status: 200 }),
  });
  await expect(denied.sendMessage('456', 'Ответ', 987654)).rejects.toMatchObject<VkApiError>({ permanent: true, code: 901 });
});

it('vk_request_timeout_is_transient_and_aborts_the_http_request', async () => {
  const { createVkClient, VkApiError } = await import('../../src/platform/vk/client.js');
  let requestSignal: AbortSignal | null = null;
  const client = createVkClient({
    accessToken: 'test-token',
    groupId: 123,
    apiVersion: '5.199',
    requestTimeoutMs: 5,
    fetcher: async (_url, init) => new Promise<Response>((_resolve, reject) => {
      requestSignal = init?.signal ?? null;
      if (!requestSignal) {
        reject(new Error('missing request timeout signal'));
        return;
      }
      requestSignal.addEventListener('abort', () => reject(new Error('aborted')), { once: true });
    }),
  });

  await expect(client.sendMessage('456', 'Ответ', 987654)).rejects.toMatchObject<VkApiError>({
    permanent: false,
    code: null,
  });
  expect(requestSignal).toBeInstanceOf(AbortSignal);
  expect(requestSignal?.aborted).toBe(true);
});

it('vk_client_sends_the_keyboard_with_a_reply', async () => {
  const { createVkClient } = await import('../../src/platform/vk/client.js');
  let body = new URLSearchParams();
  const client = createVkClient({
    accessToken: 'test', groupId: 123, apiVersion: '5.199',
    fetcher: async (_url, init) => {
      body = init?.body as URLSearchParams;
      return new Response(JSON.stringify({ response: 1 }), { status: 200 });
    },
  });
  const keyboard = { one_time: false as const, buttons: [[{ action: { type: 'text' as const, label: 'Сегодня' }, color: 'primary' as const }]] };
  await client.sendMessage('456', 'Привет!', 12, keyboard);
  expect(JSON.parse(body.get('keyboard') ?? 'null')).toEqual(keyboard);
});
