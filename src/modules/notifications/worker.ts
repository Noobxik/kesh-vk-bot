import type { Change } from '../schedule/model.js';
import { renderChanges } from './renderer.js';
import { VkApiError } from '../../platform/vk/client.js';

export type NotificationJob = {
  id: string;
  vkId: string;
  randomId: number;
  attempts: number;
  changes: Change[];
};

export type RecipientState = {
  enabled: boolean;
  currentGroupId: string | null;
  revisionGroupId: string;
};

export type NotificationRepository = {
  claim(notificationId: string): Promise<NotificationJob | null>;
  getRecipientState(job: NotificationJob): Promise<RecipientState | null>;
  markSent(notificationId: string): Promise<void>;
  markFailed(notificationId: string, error: string): Promise<void>;
  scheduleRetry(notificationId: string, error: string, nextAttemptAt: Date): Promise<void>;
};

export type MessageSender = (vkId: string, text: string, randomId: number) => Promise<void>;

export type ProcessorOptions = {
  maxAttempts?: number;
  retryDelaysMs?: number[];
  now?: () => Date;
};

const DEFAULT_RETRY_DELAYS = [5_000, 30_000, 120_000, 600_000, 3_600_000];

export class NotificationProcessor {
  private readonly maxAttempts: number;
  private readonly retryDelaysMs: number[];
  private readonly now: () => Date;

  constructor(
    private readonly repository: NotificationRepository,
    private readonly sendMessage: MessageSender,
    options: ProcessorOptions = {},
  ) {
    this.maxAttempts = options.maxAttempts ?? 5;
    this.retryDelaysMs = options.retryDelaysMs ?? DEFAULT_RETRY_DELAYS;
    this.now = options.now ?? (() => new Date());
  }

  async processNotification(notificationId: string): Promise<'sent' | 'retry_scheduled' | 'failed' | 'skipped'> {
    const job = await this.repository.claim(notificationId);
    if (!job) return 'skipped';

    try {
      const recipient = await this.repository.getRecipientState(job);
      if (!recipient || !recipient.enabled || recipient.currentGroupId !== recipient.revisionGroupId) {
        await this.repository.markFailed(notificationId, 'Recipient unsubscribed or changed groups before delivery.');
        return 'skipped';
      }

      await this.sendMessage(job.vkId, renderChanges(job.changes), job.randomId);
      await this.repository.markSent(notificationId);
      return 'sent';
    } catch (error) {
      const message = errorMessage(error);
      if ((error instanceof VkApiError && error.permanent) || job.attempts >= this.maxAttempts) {
        await this.repository.markFailed(notificationId, message);
        return 'failed';
      }
      const delayIndex = Math.min(Math.max(job.attempts - 1, 0), this.retryDelaysMs.length - 1);
      const delay = this.retryDelaysMs[delayIndex] ?? 60_000;
      await this.repository.scheduleRetry(notificationId, message, new Date(this.now().getTime() + delay));
      return 'retry_scheduled';
    }
  }
}

export type NotificationQueue = {
  claimDueIds(limit: number): Promise<string[]>;
};

export class NotificationWorker {
  constructor(
    private readonly queue: NotificationQueue,
    private readonly processor: NotificationProcessor,
    private readonly options: { batchSize?: number; pollIntervalMs?: number; onError?: (error: unknown) => void } = {},
  ) {}

  async run(signal: AbortSignal): Promise<void> {
    const batchSize = this.options.batchSize ?? 25;
    const pollIntervalMs = this.options.pollIntervalMs ?? 1_000;
    while (!signal.aborted) {
      try {
        const ids = await this.queue.claimDueIds(batchSize);
        for (const id of ids) {
          if (signal.aborted) break;
          try {
            await this.processor.processNotification(id);
          } catch (error) {
            this.options.onError?.(error);
          }
        }
        if (ids.length > 0) continue;
      } catch (error) {
        this.options.onError?.(error);
      }
      await delay(pollIntervalMs, signal);
    }
  }
}

function errorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.slice(0, 1_000);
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
