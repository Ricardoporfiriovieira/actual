import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Worker } from 'node:worker_threads';

import createDebug from 'debug';

import { SecretName, secretsService } from '#services/secrets-service';

import type { AgentQueryResult } from '@actual-app/core/types/ai-actions';

import type {
  BudgetPayload,
  WorkerInitData,
  WorkerMessage,
  WorkerResponse,
} from './worker';

const debug = createDebug('actual:ai-manager');

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const DEFAULT_TIMEOUT_MS = 120_000;

export type RunQueryOptions = {
  timeoutMs?: number;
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
  return new URL('./worker.js', import.meta.url);
}

export class AIWorkerManager {
  async runQuery(
    userId: string,
    budgetId: string,
    query: string,
    options: RunQueryOptions = {},
  ): Promise<AgentQueryResult> {
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    const factory = options.workerFactory ?? defaultWorkerFactory;
    const budgetData = options.budgetData ?? {
      transactions: [],
      accounts: [],
      categories: [],
      rules: [], // ADD — matches BudgetPayload type
      payees: [],
      accountBalances: {},
    };
    const aiKeys = await this.loadKeys();

    const initData: WorkerInitData = { userId, budgetId, aiKeys };
    const worker = factory(resolveWorkerScript(), {
      workerData: initData,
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
    const [gemini, claude, activeProvider, geminiModel, claudeModel] =
      await Promise.all([
        secretsService.get(SecretName.ai_gemini_api_key),
        secretsService.get(SecretName.ai_claude_api_key),
        secretsService.get(SecretName.ai_active_provider),
        secretsService.get(SecretName.ai_gemini_model),
        secretsService.get(SecretName.ai_claude_model),
      ]);
    return {
      gemini: gemini ?? undefined,
      claude: claude ?? undefined,
      activeProvider: activeProvider ?? 'auto',
      geminiModel: geminiModel ?? undefined,
      claudeModel: claudeModel ?? undefined,
    };
  }

  private async runWithTimeout(
    worker: WorkerLike,
    budgetId: string,
    query: string,
    timeoutMs: number,
    budgetData: BudgetPayload,
  ): Promise<AgentQueryResult> {
    return await new Promise((resolve, reject) => {
      let settled = false;
      let sentLoadBudget = false;
      let sentQueryAgent = false;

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
        if (action === 'resolve') resolve(value as AgentQueryResult);
        else reject(value as Error);
      };

      const timer = setTimeout(() => {
        void settle(
          'reject',
          new Error(`AI worker timed out after ${timeoutMs}ms`),
        );
      }, timeoutMs);

      worker.on('message', (message: WorkerResponse) => {
        debug('manager received message: %s', message.type);
        switch (message.type) {
          case 'READY': {
            if (!sentLoadBudget) {
              sentLoadBudget = true;
              worker.postMessage({
                type: 'LOAD_BUDGET',
                budgetId,
                data: budgetData,
              });
            }
            return;
          }
          case 'BUDGET_LOADED': {
            if (!sentQueryAgent) {
              sentQueryAgent = true;
              worker.postMessage({ type: 'QUERY_AGENT', query });
            }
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
            void settle(
              'reject',
              new Error(
                `Unexpected worker message: ${JSON.stringify(message)}`,
              ),
            );
            return;
          }
        }
      });

      worker.on('error', err => {
        console.error('[manager] worker error:', err);
        void settle('reject', err);
      });

      worker.on('exit', code => {
        console.log('[manager] worker exited with code:', code);
        if (!settled) {
          void settle(
            'reject',
            new Error(
              `AI worker exited (code ${code}) before returning a result`,
            ),
          );
        }
      });
    });
  }
}
