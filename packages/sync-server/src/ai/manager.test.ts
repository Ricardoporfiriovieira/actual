import { EventEmitter } from 'node:events';

import { describe, expect, it, vi } from 'vitest';

import { AIWorkerManager } from './manager';
import type { WorkerLike } from './manager';
import type { WorkerMessage, WorkerResponse } from './worker';

vi.mock('#services/secrets-service', () => ({
  SecretName: {
    ai_gemini_api_key: 'ai_gemini_api_key',
    ai_claude_api_key: 'ai_claude_api_key',
  },
  secretsService: {
    get: vi.fn(async (name: string) => {
      if (name === 'ai_gemini_api_key') return 'gemini-test-key';
      if (name === 'ai_claude_api_key') return 'claude-test-key';
      return null;
    }),
  },
}));

class FakeWorker extends EventEmitter implements WorkerLike {
  postedMessages: WorkerMessage[] = [];
  terminated = false;
  private readyEmitted = false;

  constructor(
    private readonly behaviour: (
      worker: FakeWorker,
      message: WorkerMessage,
    ) => void,
    private readonly autoReady = true,
  ) {
    super();
  }

  // Emit READY only after the manager has subscribed to messages — emitting
  // earlier would race against runQuery's async setup and lose the signal.
  override on(
    event: 'message',
    listener: (value: WorkerResponse) => void,
  ): this;
  override on(event: 'error', listener: (err: Error) => void): this;
  override on(event: 'exit', listener: (code: number) => void): this;
  override on(
    event: string | symbol,
    listener: (...args: never[]) => void,
  ): this {
    super.on(event, listener as (...args: unknown[]) => void);
    if (event === 'message' && this.autoReady && !this.readyEmitted) {
      this.readyEmitted = true;
      queueMicrotask(() => this.emit('message', { type: 'READY' }));
    }
    return this;
  }

  postMessage(value: WorkerMessage): void {
    this.postedMessages.push(value);
    queueMicrotask(() => this.behaviour(this, value));
  }

  async terminate(): Promise<number> {
    this.terminated = true;
    queueMicrotask(() => this.emit('exit', 0));
    return 0;
  }
}

describe('AIWorkerManager', () => {
  it('spawns a worker, drives the load+query handshake, and returns the result', async () => {
    const manager = new AIWorkerManager();

    const worker = new FakeWorker((w, message) => {
      const response: WorkerResponse =
        message.type === 'LOAD_BUDGET'
          ? { type: 'BUDGET_LOADED', budgetId: message.budgetId }
          : {
              type: 'QUERY_RESULT',
              result: { budgetId: 'budget-1', echo: message.query },
            };
      w.emit('message', response);
    });

    const result = await manager.runQuery(
      'user-1',
      'budget-1',
      'list my accounts',
      { workerFactory: () => worker },
    );

    expect(result).toEqual({ budgetId: 'budget-1', echo: 'list my accounts' });
    expect(worker.postedMessages).toEqual([
      {
        type: 'LOAD_BUDGET',
        budgetId: 'budget-1',
        data: {
          transactions: [],
          accounts: [],
          categories: [],
          rules: [],
          payees: [],
          accountBalances: {},
        },
      },
      { type: 'QUERY_AGENT', query: 'list my accounts' },
    ]);
    expect(worker.terminated).toBe(true);
  });

  it('passes decrypted AI keys through workerData', async () => {
    const manager = new AIWorkerManager();
    const seenInit: Array<unknown> = [];

    const worker = new FakeWorker((w, message) => {
      if (message.type === 'LOAD_BUDGET') {
        w.emit('message', {
          type: 'BUDGET_LOADED',
          budgetId: message.budgetId,
        });
      } else {
        w.emit('message', { type: 'QUERY_RESULT', result: 'ok' });
      }
    });

    await manager.runQuery('user-1', 'budget-1', 'q', {
      workerFactory: (_script, options) => {
        seenInit.push(options.workerData);
        return worker;
      },
    });

    expect(seenInit[0]).toMatchObject({
      userId: 'user-1',
      budgetId: 'budget-1',
      aiKeys: { gemini: 'gemini-test-key', claude: 'claude-test-key' },
    });
  });

  it('rejects and terminates the worker when it does not respond in time', async () => {
    const manager = new AIWorkerManager();
    const worker = new FakeWorker(() => {
      // Drop the message — never reply.
    });

    await expect(
      manager.runQuery('user-1', 'budget-1', 'q', {
        workerFactory: () => worker,
        timeoutMs: 25,
      }),
    ).rejects.toThrow(/timed out after 25ms/);
    expect(worker.terminated).toBe(true);
  });

  it('rejects when the worker reports an error', async () => {
    const manager = new AIWorkerManager();
    const worker = new FakeWorker((w, message) => {
      if (message.type === 'LOAD_BUDGET') {
        w.emit('message', { type: 'ERROR', error: 'kaboom' });
      }
    });

    await expect(
      manager.runQuery('user-1', 'budget-1', 'q', {
        workerFactory: () => worker,
      }),
    ).rejects.toThrow('kaboom');
    expect(worker.terminated).toBe(true);
  });

  it('rejects when the worker exits before returning a result', async () => {
    const manager = new AIWorkerManager();
    const worker = new FakeWorker((w, message) => {
      if (message.type === 'LOAD_BUDGET') {
        w.emit('message', {
          type: 'BUDGET_LOADED',
          budgetId: message.budgetId,
        });
      } else if (message.type === 'QUERY_AGENT') {
        // Agent died before producing a result.
        queueMicrotask(() => w.emit('exit', 137));
      }
    });

    await expect(
      manager.runQuery('user-1', 'budget-1', 'q', {
        workerFactory: () => worker,
      }),
    ).rejects.toThrow(/exited \(code 137\) before returning a result/);
  });
});
