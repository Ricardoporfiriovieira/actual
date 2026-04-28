import { describe, expect, it } from 'vitest';

import { ActionCollector } from './action-collector.js';

const categorizeAction = {
  type: 'categorize_transaction' as const,
  transactionId: 'tx-1',
  categoryId: 'cat-1',
};

const createRuleAction = {
  type: 'create_rule' as const,
  rule: {
    stage: null as null,
    conditionsOp: 'and' as const,
    conditions: [
      { field: 'payee' as const, op: 'is' as const, value: 'payee-uuid-1' },
    ],
    actions: [
      { field: 'category' as const, op: 'set' as const, value: 'cat-uuid-1' },
    ],
  },
};

describe('ActionCollector', () => {
  it('returns an empty array when no actions have been added', () => {
    const collector = new ActionCollector();
    expect(collector.getAll()).toEqual([]);
  });

  it('returns the single added action', () => {
    const collector = new ActionCollector();
    collector.add(categorizeAction);
    expect(collector.getAll()).toEqual([categorizeAction]);
  });

  it('returns multiple actions in insertion order', () => {
    const collector = new ActionCollector();
    collector.add(categorizeAction);
    collector.add(createRuleAction);
    expect(collector.getAll()).toEqual([categorizeAction, createRuleAction]);
  });

  it('getAll returns a copy — mutating it does not affect the collector', () => {
    const collector = new ActionCollector();
    collector.add(categorizeAction);
    const first = collector.getAll();
    first.push(createRuleAction); // mutate the copy
    expect(collector.getAll()).toHaveLength(1); // internal array unchanged
  });
});
