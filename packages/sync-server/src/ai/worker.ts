import { parentPort, workerData } from 'node:worker_threads';

import type { AccountEntity } from '@actual-app/core/types/models/account';
import type { CategoryEntity } from '@actual-app/core/types/models/category';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';
import createDebug from 'debug';

const debug = createDebug('actual:ai-worker');

export type BudgetPayload = {
  transactions: TransactionEntity[];
  accounts: AccountEntity[];
  categories: CategoryEntity[];
};

export type WorkerInitData = {
  budgetId: string;
  userId: string;
  aiKeys?: {
    gemini?: string;
    claude?: string;
  };
};

export type WorkerMessage =
  | { type: 'LOAD_BUDGET'; budgetId: string; data: BudgetPayload }
  | { type: 'QUERY_AGENT'; query: string };

export type WorkerResponse =
  | { type: 'READY' }
  | { type: 'BUDGET_LOADED'; budgetId: string }
  | { type: 'QUERY_RESULT'; result: unknown }
  | { type: 'ERROR'; error: string };

if (!parentPort) {
  throw new Error('ai/worker.ts must be spawned as a worker thread');
}

const port = parentPort;
const init = (workerData ?? {}) as Partial<WorkerInitData>;

let loadedBudgetId: string | null = null;

function send(message: WorkerResponse): void {
  port.postMessage(message);
}

port.on('message', async (message: WorkerMessage) => {
  try {
    switch (message.type) {
      case 'LOAD_BUDGET': {
        // Placeholder: a future plan in this phase will wire this to a
        // real loot-core handler. For now the worker just records which
        // budget it has been bound to so the manager can verify isolation.
        debug('worker loading budget %s', message.budgetId);
        loadedBudgetId = message.budgetId;
        send({ type: 'BUDGET_LOADED', budgetId: message.budgetId });
        break;
      }

      case 'QUERY_AGENT': {
        // Placeholder: plan 04-04 will replace this with the LangChain
        // agent invocation. Today it just echoes back enough context for
        // the manager's tests to assert end-to-end message flow.
        if (!loadedBudgetId) {
          throw new Error('Cannot run QUERY_AGENT before LOAD_BUDGET');
        }
        send({
          type: 'QUERY_RESULT',
          result: {
            budgetId: loadedBudgetId,
            echo: message.query,
          },
        });
        break;
      }

      default: {
        const exhaustiveCheck: never = message;
        throw new Error(
          `Unknown message type: ${JSON.stringify(exhaustiveCheck)}`,
        );
      }
    }
  } catch (err) {
    send({
      type: 'ERROR',
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

debug('ai worker started for budget %s (user %s)', init.budgetId, init.userId);
send({ type: 'READY' });
