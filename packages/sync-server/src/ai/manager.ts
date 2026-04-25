import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

import createDebug from 'debug';

import { SecretName, secretsService } from '#services/secrets-service';

import type {
  BudgetPayload,
  WorkerInitData,
  WorkerMessage,
  WorkerResponse,
} from './worker';

const debug = createDebug('actual:ai-manager');

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_TIMEOUT_MS = 30_000;

export type RunQueryOptions = {
  /** Override the default 30s wall-clock budget. */
  timeoutMs?: number;
  /**
   * Inject a custom Worker factory — used by tests so they can run the
   * manager's behaviour without spawning a real Node thread. Must conform
   * to a minimal subset of the `node:worker_threads` Worker contract that
   * the manager actually exercises.
   */
  workerFactory?: WorkerFactory;
  budgetData?: BudgetPayload;
};

export type WorkerFactory = (
  scriptPath: string | URL,
  options: { workerData: WorkerInitData; execArgv: string[] },
) => WorkerLike;

export type WorkerLike = {
  on(event: 'message', listener: (value: WorkerResponse) => void): unknown;
  on(event: 'error', listener: (err: Error) => void): unknown;
  on(event: 'exit', listener: (code: number) => void): unknown;
  postMessage(value: WorkerMessage): void;
  terminate(): Promise<number>;
};

const defaultWorkerFactory: WorkerFactory = (script, options) =>
  new Worker(script, options) as unknown as WorkerLike;

function resolveWorkerScript(): URL {
  // In production the build step compiles src/ai/worker.ts to
  // build/src/ai/worker.js next to manager.js. In dev/test the loader
  // configured by register-loader.mjs maps the same .js URL to the .ts
  // source.
  return new URL('./worker.js', import.meta.url);
}

export class AIWorkerManager {
  /**
   * Run a query inside a fresh, single-use AI worker. A new worker is
   * spawned per request — this is intentional: the worker holds budget
   * state, decrypted API keys, and LLM session memory, all of which must
   * be discarded once the request completes (research SEC notes T-04-04).
   */
  async runQuery(
    userId: string,
    budgetId: string,
    query: string,
    options: RunQueryOptions = {},
  ): Promise<unknown> {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const factory = options.workerFactory ?? defaultWorkerFactory;
    const budgetData = options.budgetData ?? {
      transactions: [],
      accounts: [],
      categories: [],
    };
    const aiKeys = await this.loadKeys();

    const initData: WorkerInitData = { userId, budgetId, aiKeys };
    const worker = factory(resolveWorkerScript(), {
      workerData: initData,
      // Inherit loader flags (e.g. --import register-loader.mjs in tests)
      // so the worker can resolve TypeScript sources during development.
      execArgv: process.execArgv,
    });

    debug('spawned ai worker for user=%s budget=%s', userId, budgetId);

    return await this.runWithTimeout(
      worker,
      budgetId,
      query,
      timeoutMs,
      budgetData,
    );
  }

  private async loadKeys(): Promise<WorkerInitData['aiKeys']> {
    const [gemini, claude] = await Promise.all([
      secretsService.get(SecretName.ai_gemini_api_key),
      secretsService.get(SecretName.ai_claude_api_key),
    ]);
    return {
      gemini: gemini ?? undefined,
      claude: claude ?? undefined,
    };
  }

  private async runWithTimeout(
    worker: WorkerLike,
    budgetId: string,
    query: string,
    timeoutMs: number,
    budgetData: BudgetPayload,
  ): Promise<unknown> {
    return await new Promise((resolve, reject) => {
      let settled = false;
      let ready = false;

      const settle = async (
        action: 'resolve' | 'reject',
        value: unknown,
      ): Promise<void> => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          await worker.terminate();
        } catch (err) {
          debug('worker termination failed: %s', err);
        }
        if (action === 'resolve') resolve(value);
        else reject(value as Error);
      };

      const timer = setTimeout(() => {
        void settle(
          'reject',
          new Error(`AI worker timed out after ${timeoutMs}ms`),
        );
      }, timeoutMs);

      worker.on('message', (message: WorkerResponse) => {
        switch (message.type) {
          case 'READY': {
            ready = true;
            worker.postMessage({
              type: 'LOAD_BUDGET',
              budgetId,
              data: budgetData,
            });
            return;
          }
          case 'BUDGET_LOADED': {
            worker.postMessage({ type: 'QUERY_AGENT', query });
            return;
          }
          case 'QUERY_RESULT': {
            void settle('resolve', message.result);
            return;
          }
          case 'ERROR': {
            void settle('reject', new Error(message.error));
            return;
          }
          default: {
            const exhaustive: never = message;
            void settle(
              'reject',
              new Error(
                `Unexpected worker message: ${JSON.stringify(exhaustive)}`,
              ),
            );
            return;
          }
        }
      });

      worker.on('error', err => {
        void settle('reject', err);
      });

      worker.on('exit', code => {
        if (!settled) {
          void settle(
            'reject',
            new Error(
              ready
                ? `AI worker exited (code ${code}) before returning a result`
                : `AI worker failed to start (exit code ${code})`,
            ),
          );
        }
      });
    });
  }
}

// Internal export used by tests to verify the resolved worker script path
// without needing to touch the manager's private state.
export const __testing = { resolveWorkerScript, __dirname };
