import type { Handlers } from '@actual-app/core/types/handlers';

import { redact } from './redaction-config.js';

export type ToolContext = {
  send: <K extends keyof Handlers, T extends Handlers[K]>(
    name: K,
    args?: Parameters<T>[0],
  ) => Promise<Awaited<ReturnType<T>>>;
};

type RawTransaction = Record<string, unknown>;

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

export async function get_budget_summary(
  context: ToolContext,
  { month }: { month?: string },
) {
  const targetMonth = month || new Date().toISOString().slice(0, 7);
  const allData = (await context.send('query')) as { data: RawTransaction[] };

  const monthTransactions = allData.data.filter(t =>
    (t.date as string).startsWith(targetMonth),
  );

  const totalSpent = monthTransactions
    .filter(t => (t.amount as number) < 0)
    .reduce((sum, t) => sum + Math.abs(t.amount as number), 0);

  const totalIncome = monthTransactions
    .filter(t => (t.amount as number) > 0)
    .reduce((sum, t) => sum + (t.amount as number), 0);

  return redact({
    month: targetMonth,
    totalSpent: totalSpent / 100,
    totalIncome: totalIncome / 100,
    netBalance: (totalIncome - totalSpent) / 100,
    transactionCount: monthTransactions.length,
  });
}

export async function list_accounts(context: ToolContext) {
  const accounts = (await context.send('accounts-get')) as unknown[];
  return redact(accounts);
}

export async function get_uncategorized_transactions(context: ToolContext) {
  const allData = (await context.send('query')) as { data: RawTransaction[] };
  const all = allData.data;
  const uncategorized = all.filter(
    (t: RawTransaction) => !t.category || t.category_name === null,
  );
  console.log(
    `[tool:get_uncategorized_transactions] total:${all.length} uncategorized:${uncategorized.length}`,
  );
  return redact({
    count: uncategorized.length,
    transactionIds: uncategorized.map((t: RawTransaction) => t.id),
    sample: uncategorized.slice(0, 10).map((t: RawTransaction) => ({
      id: t.id,
      date: t.date,
      amount: t.amount,
      payee_name: t.payee_name,
      account: t.account,
    })),
  });
}

export async function get_transactions(
  context: ToolContext,
  {
    accountId,
    startDate,
    endDate,
  }: {
    accountId?: string;
    startDate?: string;
    endDate?: string;
  },
) {
  const allData = (await context.send('query')) as { data: RawTransaction[] };

  const transactions = allData.data.filter((t: RawTransaction) => {
    if (accountId && t.account !== accountId) return false;
    if (startDate && (t.date as string) < startDate) return false;
    if (endDate && (t.date as string) > endDate) return false;
    return true;
  });

  return redact(transactions);
}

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
  await context.send(
    'transaction-update',
    // Handler type requires full TransactionEntity but the API accepts partials
    {
      id: transactionId,
      category: suggestedCategoryId,
    } as unknown as Parameters<Handlers['transaction-update']>[0],
  );
  return { success: true, transactionId, categoryId: suggestedCategoryId };
}
