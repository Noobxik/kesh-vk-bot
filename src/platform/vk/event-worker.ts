import { createHash } from 'node:crypto';
import type { UserMessageService } from './router.js';
import { handleBotMessage, type VkKeyboard, type BotDependencies } from './bot.js';
import { VkApiError } from './client.js';
import type { VkEventJob } from './event-repository.js';

export type VkEventRepository = {
  claim(eventId: string): Promise<VkEventJob | null>;
  markProcessed(eventId: string): Promise<void>;
  scheduleRetry(eventId: string, message: string, nextAttemptAt: Date): Promise<void>;
  markFailed(eventId: string, message: string): Promise<void>;
};

export type VkEventWorkerQueue = {
  claimDueIds(limit: number): Promise<string[]>;
};

export class VkEventProcessor {
  constructor(
    private readonly repository: VkEventRepository,
    private readonly users: UserMessageService,
    private readonly listAvailableGroups: () => Promise<string[]>,
    private readonly sendMessage: (vkId: string, text: string, randomId: number, keyboard?: VkKeyboard) => Promise<void>,
    private readonly options: { maxAttempts?: number; now?: () => Date } = {},
    private readonly routingOptions: Pick<BotDependencies, 'getSchedule' | 'getChanges' | 'timeZone' | 'now'> = {},
  ) {}

  async processEvent(eventId: string): Promise<'processed' | 'retry_scheduled' | 'failed' | 'skipped'> {
    const job = await this.repository.claim(eventId);
    if (!job) return 'skipped';
    try {
      const reply = await handleBotMessage(job.vkId, job.text, {
        users: this.users,
        listAvailableGroups: this.listAvailableGroups,
        ...this.routingOptions,
      });
      await this.sendMessage(job.vkId, reply.text, randomIdForEvent(job.eventId), reply.keyboard);
      await this.repository.markProcessed(eventId);
      return 'processed';
    } catch (error) {
      const message = (error instanceof Error ? error.message : String(error)).slice(0, 1_000);
      const maxAttempts = this.options.maxAttempts ?? 5;
      if ((error instanceof VkApiError && error.permanent) || job.attempts >= maxAttempts) {
        await this.repository.markFailed(eventId, message);
        return 'failed';
      }
      const delay = retryDelay(job.attempts);
      const now = this.options.now ?? (() => new Date());
      await this.repository.scheduleRetry(eventId, message, new Date(now().getTime() + delay));
      return 'retry_scheduled';
    }
  }
}

export class VkEventWorker {
  constructor(
    private readonly queue: VkEventWorkerQueue,
    private readonly processor: VkEventProcessor,
    private readonly onError: (error: unknown) => void = () => undefined,
  ) {}

  async run(signal: AbortSignal): Promise<void> {
    while (!signal.aborted) {
      try {
        const ids = await this.queue.claimDueIds(25);
        for (const id of ids) {
          if (signal.aborted) break;
          try {
            await this.processor.processEvent(id);
          } catch (error) {
            this.onError(error);
          }
        }
        if (ids.length > 0) continue;
      } catch (error) {
        this.onError(error);
      }
      await delay(1_000, signal);
    }
  }
}

export function randomIdForEvent(eventId: string): number {
  const value = createHash('sha256').update(eventId).digest().readUInt32BE(0) & 0x7fffffff;
  return value || 1;
}

function retryDelay(attempt: number): number {
  const intervals = [5_000, 30_000, 120_000, 600_000, 3_600_000];
  return intervals[Math.min(Math.max(attempt - 1, 0), intervals.length - 1)] ?? 60_000;
}

function delay(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    if (signal.aborted) return resolve();
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', abort);
      resolve();
    }, milliseconds);
    const abort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener('abort', abort, { once: true });
  });
}
