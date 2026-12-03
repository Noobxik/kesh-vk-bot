import { timingSafeEqual } from 'node:crypto';

export type CallbackQueue = {
  enqueue(event: { eventId: string; groupId: number; eventType: string; payload: { vkId: string; text: string } }): Promise<void>;
};

export type CallbackConfig = {
  groupId: number;
  secret: string;
  confirmationToken: string;
};

export type CallbackResult = { statusCode: number; body: string };

export function createCallbackHandler(config: CallbackConfig, queue: CallbackQueue) {
  return async function handleCallback(payload: unknown): Promise<CallbackResult> {
    if (!isRecord(payload) || typeof payload.type !== 'string' || !Number.isSafeInteger(payload.group_id)) {
      return { statusCode: 400, body: 'invalid request' };
    }
    if (payload.group_id !== config.groupId) return { statusCode: 403, body: 'forbidden' };
    if (!constantTimeEqual(payload.secret, config.secret)) return { statusCode: 403, body: 'forbidden' };

    if (payload.type === 'confirmation') {
      return { statusCode: 200, body: config.confirmationToken };
    }
    if (payload.type !== 'message_new') return { statusCode: 200, body: 'ok' };
    if (typeof payload.event_id !== 'string' || !payload.event_id.trim()) {
      return { statusCode: 400, body: 'missing event id' };
    }

    const message = getMessage(payload.object);
    if (!message) return { statusCode: 200, body: 'ok' };
    try {
      await queue.enqueue({
        eventId: payload.event_id,
        groupId: config.groupId,
        eventType: payload.type,
        payload: message,
      });
    } catch {
      // Non-2xx makes VK retry because the durable queue did not confirm the event.
      return { statusCode: 503, body: 'retry' };
    }
    return { statusCode: 200, body: 'ok' };
  };
}

function getMessage(value: unknown): { vkId: string; text: string } | null {
  if (!isRecord(value)) return null;
  const message = isRecord(value.message) ? value.message : value;
  const rawId = message.from_id;
  const vkId = typeof rawId === 'number' && Number.isSafeInteger(rawId)
    ? String(rawId)
    : typeof rawId === 'string'
      ? rawId
      : '';
  if (!/^[1-9]\d{0,19}$/.test(vkId)) return null;
  return { vkId, text: typeof message.text === 'string' ? message.text : '' };
}

function constantTimeEqual(value: unknown, expected: string): boolean {
  if (typeof value !== 'string') return false;
  const actualBytes = Buffer.from(value, 'utf8');
  const expectedBytes = Buffer.from(expected, 'utf8');
  if (actualBytes.length !== expectedBytes.length) return false;
  return timingSafeEqual(actualBytes, expectedBytes);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
