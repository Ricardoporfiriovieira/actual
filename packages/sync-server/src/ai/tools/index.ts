import type { PendingAction } from '@actual-app/core/types/ai-actions';
import type { Handlers } from '@actual-app/core/types/handlers';
import type {
  NewRuleEntity,
  RuleActionEntity,
  RuleEntity,
} from '@actual-app/core/types/models/rule';

import { redact } from './redaction-config.js';

type Collector = { add: (action: PendingAction) => void };

/** UUID pattern: 8-4-4-4-12 hex chars */
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function resolveId(id: unknown, map: Record<string, string>): string {
  if (typeof id !== 'string') return String(id);
  if (UUID_REGEX.test(id)) return map[id] ? `'${map[id]}'` : `[${id}]`;
  return String(id);
}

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

export async function list_rules(context: ToolContext) {
  const rules = (await context.send('rules-get')) as RuleEntity[];
  const { list: categories } = (await context.send('get-categories')) as {
    list: Array<{ id: string; name: string }>;
  };
  const categoryMap: Record<string, string> = Object.fromEntries(
    categories.map(c => [c.id, c.name]),
  );

  const formatted = rules.map(rule => {
    const conditionsSummary = rule.conditions
      .map(c => {
        const val = Array.isArray(c.value)
          ? c.value.map(v => resolveId(v, categoryMap)).join(', ')
          : resolveId(c.value, categoryMap);
        return `${c.field} ${c.op} ${val}`;
      })
      .join(` ${rule.conditionsOp} `);

    const actionsSummary = rule.actions
      .map(a => {
        if ('field' in a && 'value' in a) {
          return `${a.op} ${a.field} → ${resolveId(a.value, categoryMap)}`;
        }
        return a.op;
      })
      .join(', ');

    return {
      id: rule.id,
      stage: rule.stage ?? 'null',
      conditionsOp: rule.conditionsOp,
      conditionsSummary: conditionsSummary || '(no conditions)',
      actionsSummary: actionsSummary || '(no actions)',
    };
  });

  return redact({ count: formatted.length, rules: formatted });
}

export async function suggest_rules_for_uncategorized(context: ToolContext) {
  const allData = (await context.send('query')) as { data: RawTransaction[] };
  const { list: categories } = (await context.send('get-categories')) as {
    list: Array<{ id: string; name: string }>;
  };
  const categoryMap: Record<string, string> = Object.fromEntries(
    categories.map(c => [c.id, c.name]),
  );

  const allTransactions = allData.data;

  // Group ALL transactions by payee_name (for category frequency inference)
  const payeeCategoryFreq: Record<string, Record<string, number>> = {};
  for (const t of allTransactions) {
    const payeeName = t.payee_name as string | null;
    const category = t.category as string | null;
    if (!payeeName || !category) continue;
    const key = payeeName.trim().toLowerCase();
    payeeCategoryFreq[key] ??= {};
    payeeCategoryFreq[key][category] =
      (payeeCategoryFreq[key][category] ?? 0) + 1;
  }

  // Collect uncategorized transactions grouped by payee
  const uncategorizedByPayee: Record<string, RawTransaction[]> = {};
  for (const t of allTransactions) {
    const payeeName = t.payee_name as string | null;
    const category = t.category as string | null;
    if (!payeeName || category) continue; // skip if no payee or already categorized
    const key = payeeName.trim().toLowerCase();
    uncategorizedByPayee[key] ??= [];
    uncategorizedByPayee[key].push(t);
  }

  const suggestions = Object.entries(uncategorizedByPayee)
    .slice(0, 10) // cap at 10
    .map(([key, txns]) => {
      const displayName = (txns[0].payee_name as string) ?? key;
      const freq = payeeCategoryFreq[key] ?? {};
      const topCategoryId =
        Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
      const topCategoryName = topCategoryId
        ? (categoryMap[topCategoryId] ?? null)
        : null;

      return {
        payeeName: displayName,
        suggestedCategoryName: topCategoryName,
        suggestedCategoryId: topCategoryId,
        transactionCount: txns.length,
        sampleTransactions: txns.slice(0, 3).map(t => ({
          id: t.id,
          date: t.date,
          amount: t.amount,
          payee_name: t.payee_name,
        })),
      };
    });

  return redact({ count: suggestions.length, suggestions });
}

export async function get_uncategorized_transactions(context: ToolContext) {
  const allData = (await context.send('query')) as { data: RawTransaction[] };
  const all = allData.data;
  const uncategorized = all.filter((t: RawTransaction) => !t.category);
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

export async function create_rule(
  context: ToolContext,
  collector: Collector,
  {
    stage,
    conditionsOp,
    conditions,
    actions,
  }: {
    stage: 'pre' | null | 'post';
    conditionsOp: 'and' | 'or';
    conditions: Array<{ field: string; op: string; value: unknown }>;
    actions: Array<{ op: string; field?: string; value?: unknown }>;
  },
) {
  // Validate category UUIDs in conditions and actions
  const { list: categories } = (await context.send('get-categories')) as {
    list: Array<{ id: string; name: string }>;
  };
  const categoryMap: Record<string, string> = Object.fromEntries(
    categories.map(c => [c.id, c.name]),
  );

  const allValues = [
    ...conditions.map(c => c.value),
    ...actions.map(a => a.value),
  ];

  // NOTE: Only category UUIDs are validated here (D-11 partial delivery).
  // Payee UUID validation is deferred — it requires a 'payees-get' case in
  // worker.ts and a BudgetPayload.payees field, which are not yet implemented.

  // Flatten array values (e.g. oneOf/notOneOf conditions carry arrays of UUIDs)
  const flatValues: unknown[] = [];
  for (const val of allValues) {
    if (Array.isArray(val)) flatValues.push(...val);
    else flatValues.push(val);
  }

  for (const val of flatValues) {
    if (typeof val === 'string' && UUID_REGEX.test(val) && !categoryMap[val]) {
      return {
        error: `Unknown UUID in conditions/actions: '${val}'. Use list_rules or get_budget_summary to find valid category IDs.`,
      };
    }
  }

  collector.add({
    type: 'create_rule',
    rule: { stage, conditionsOp, conditions, actions } as NewRuleEntity,
  });
  return redact({ success: true, queued: 'create_rule' });
}

export async function update_rule(
  context: ToolContext,
  collector: Collector,
  {
    ruleId,
    actions,
  }: {
    ruleId: string;
    actions: RuleActionEntity[];
  },
) {
  const rules = (await context.send('rules-get')) as RuleEntity[];
  const existing = rules.find(r => r.id === ruleId);
  if (!existing) {
    return {
      error: `Rule not found: '${ruleId}'. Use list_rules to see available rules.`,
    };
  }

  collector.add({ type: 'update_rule', ruleId, actions });
  return redact({ success: true, queued: 'update_rule' });
}
