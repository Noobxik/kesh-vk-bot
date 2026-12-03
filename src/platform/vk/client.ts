export class VkApiError extends Error {
  constructor(
    message: string,
    readonly code: number | null,
    readonly permanent: boolean,
  ) {
    super(message);
    this.name = 'VkApiError';
  }
}

import type { VkKeyboard } from './bot.js';

type VkApiResponse = {
  response?: unknown;
  error?: { error_code?: number; error_msg?: string };
};

export type VkClientOptions = {
  accessToken: string;
  groupId: number;
  apiVersion: string;
  requestTimeoutMs?: number;
  fetcher?: typeof fetch;
};

export function createVkClient(options: VkClientOptions) {
  const fetcher = options.fetcher ?? fetch;
  const requestTimeoutMs = options.requestTimeoutMs ?? 20_000;
  if (!Number.isSafeInteger(requestTimeoutMs) || requestTimeoutMs < 1) {
    throw new Error('VK request timeout must be a positive integer in milliseconds.');
  }
  return {
    async sendMessage(vkId: string, text: string, randomId: number, keyboard?: VkKeyboard): Promise<void> {
      if (!/^[1-9]\d{0,19}$/.test(vkId)) throw new Error('VK user ID must be a positive decimal integer.');
      if (!Number.isSafeInteger(randomId) || randomId < 1) throw new Error('VK random_id must be a positive integer.');

      const body = new URLSearchParams({
        user_id: vkId,
        group_id: String(options.groupId),
        random_id: String(randomId),
        message: text,
        access_token: options.accessToken,
        v: options.apiVersion,
      });
      if (keyboard) body.set('keyboard', JSON.stringify(keyboard));
      let response: Response;
      try {
        response = await fetcher('https://api.vk.ru/method/messages.send', {
          method: 'POST',
          headers: { 'content-type': 'application/x-www-form-urlencoded;charset=UTF-8' },
          body,
          signal: AbortSignal.timeout(requestTimeoutMs),
        });
      } catch (error) {
        throw new VkApiError(error instanceof Error ? error.message : String(error), null, false);
      }

      if (!response.ok) {
        const permanent = response.status >= 400
          && response.status < 500
          && response.status !== 408
          && response.status !== 429;
        throw new VkApiError(`VK API returned HTTP ${response.status}.`, null, permanent);
      }
      let payload: VkApiResponse;
      try {
        payload = await response.json() as VkApiResponse;
      } catch {
        throw new VkApiError('VK API response was not valid JSON.', null, false);
      }
      if (payload.error) {
        const code = Number.isSafeInteger(payload.error.error_code) ? Number(payload.error.error_code) : null;
        const message = payload.error.error_msg || 'VK API returned an error.';
        throw new VkApiError(message, code, code !== null && isPermanentMessageError(code));
      }
      if (!Object.hasOwn(payload, 'response')) {
        throw new VkApiError('VK API response did not contain a result.', null, false);
      }
    },
  };
}

function isPermanentMessageError(code: number): boolean {
  // VK error schema: user block/privacy/permission and message size cannot be fixed by retrying.
  return [900, 901, 902, 910, 914].includes(code);
}
