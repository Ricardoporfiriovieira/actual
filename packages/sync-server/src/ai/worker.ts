import { parentPort, workerData } from 'node:worker_threads';

import type { Handlers } from '@actual-app/core/types/handlers';
import type { AccountEntity } from '@actual-app/core/types/models/account';
import type { CategoryEntity } from '@actual-app/core/types/models/category';
import type { RuleEntity } from '@actual-app/core/types/models/rule';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';
import createDebug from 'debug';

import { createAgent } from './agent.js';

const debug = createDebug('actual:ai-worker');

export type BudgetPayload = {
  transactions: TransactionEntity[];
  accounts: AccountEntity[];
  categories: CategoryEntity[];
  rules: RuleEntity[]; // ADD — required for RULE-DATA-01
};

export type WorkerInitData = {
  budgetId: string;
  userId: string;
  aiKeys?: {
    gemini?: string;
    claude?: string;
    activeProvider?: string;
    geminiModel?: string;
    claudeModel?: string;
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

class InMemoryStore {
  private data: Record<string, unknown> = {};
  set(key: string, value: unknown) {
    this.data[key] = value;
  }
  get(key: string) {
    return this.data[key];
  }
}
const store = new InMemoryStore();

let loadedBudgetId: string | null = null;

const context = {
  send: async <K extends keyof Handlers, T extends Handlers[K]>(
    name: K,
    args?: Parameters<T>[0],
  ): Promise<Awaited<ReturnType<T>>> => {
    debug('context.send called for %s', name);
    const budgetData = store.get('budget') as BudgetPayload;

    switch (name) {
      case 'accounts-get':
        return budgetData.accounts as any;
      case 'get-categories':
        return { list: budgetData.categories } as any;
      case 'query':
        return { data: budgetData.transactions } as any;
      case 'rules-get':
        return budgetData.rules as any; // returns RuleEntity[] — matches getRules() handler return
      default:
        return [] as any;
    }
  },
};

const agent = createAgent(
  context,
  init.aiKeys?.gemini ?? '',
  init.aiKeys?.claude ?? '',
  (init.aiKeys?.activeProvider ?? 'auto') as 'auto' | 'gemini' | 'claude',
  init.aiKeys?.geminiModel,
  init.aiKeys?.claudeModel,
);

function send(message: WorkerResponse): void {
  port.postMessage(message);
}

send({ type: 'READY' });

port.on('message', async (message: WorkerMessage) => {
  try {
    switch (message.type) {
      case 'LOAD_BUDGET': {
        store.set('budget', message.data);
        loadedBudgetId = message.budgetId;
        const d = message.data;
        console.log(
          `[worker] budget loaded — transactions:${d.transactions.length} accounts:${d.accounts.length} categories:${d.categories.length} rules:${d.rules.length}`,
        );
        send({ type: 'BUDGET_LOADED', budgetId: message.budgetId });
        break;
      }
      case 'QUERY_AGENT': {
        const result = await agent.processQuery(message.query);
        send({ type: 'QUERY_RESULT', result });
        break;
      }
    }
  } catch (err) {
    send({ type: 'ERROR', error: String(err) });
  }
});
