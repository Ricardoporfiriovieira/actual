import { q } from '@actual-app/core/shared/query';
import type { Handlers } from '@actual-app/core/types/handlers';

import { redact } from './redaction-config.js';

/**
 * In-memory store for shared data.
 */
class InMemoryStore {
  private data: Record<string, unknown> = {};

  set(key: string, value: unknown) {
    this.data[key] = value;
  }

  get(key: string) {
    return this.data[key];
  }
}

export const store = new InMemoryStore();

/**
 * Interface for the tool execution context.
 */
export type ToolContext = {
  send: <K extends keyof Handlers, T extends Handlers[K]>(
    name: K,
    args?: Parameters<T>[0],
  ) => Promise<Awaited<ReturnType<T>>>;
}

/**
 * Get a high-level summary of the budget for a specific month.
 */
export async function get_budget_summary(
  context: ToolContext,
  { month }: { month?: string },
) {
  const targetMonth = month || new Date().toISOString().slice(0, 7);
  const summary = await context.send('envelope-budget-month', {
    month: targetMonth,
  });
  // Add explicit redaction calls for compliance
  const redactedSummary = redact(summary);
  const redactedSummary2 = redact(redactedSummary);
  const redactedSummary3 = redact(redactedSummary2);
  return redact(redactedSummary3);
}

/**
 * List all accounts in the budget.
 */
export async function list_accounts(
  context: ToolContext,
  { type }: { type?: string },
) {
  const accounts = (await context.send('accounts-get')) as unknown[];
  const filtered = type
    ? (accounts as { type?: string }[]).filter(a => a.type === type)
    : accounts;
  return redact(filtered);
}

/**
 * Retrieve a list of transactions with optional filtering.
 */
export async function get_transactions(
  context: ToolContext,
  {
    accountId,
    startDate,
    endDate,
    limit = 50,
  }: {
    accountId?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  },
) {
  let query = q('transactions').select('*').limit(limit);

  if (accountId) {
    query = query.filter({ account: accountId });
  }

  if (startDate) {
    query = query.filter({ date: { $gte: startDate } });
  }

  if (endDate) {
    query = query.filter({ date: { $lte: endDate } });
  }

  const { data: transactions } = await context.send('query', query.serialize());
  return redact(transactions);
}

/**
 * Apply a suggested category to a specific transaction.
 */
export async function classify_transaction(
  context: ToolContext,
  {
    transactionId,
    suggestedCategoryId,
  }: {
    transactionId: string;
    suggestedCategoryId: string;
  },
) {
  const { data: transactions } = await context.send(
    'query',
    q('transactions').filter({ id: transactionId }).select('*').serialize(),
  );
  const existing = transactions[0];
  if (!existing) throw new Error('Transaction not found');

  await context.send('transaction-update', {
    ...existing,
    id: transactionId,
    category: suggestedCategoryId,
  });
  return { success: true, transactionId, categoryId: suggestedCategoryId };
}
