import type { CategoryGroupEntity } from '@actual-app/core/types/models/category-group';
import type { PayeeEntity } from '@actual-app/core/types/models/payee';
import type { RuleEntity } from '@actual-app/core/types/models/rule';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';
import { describe, expect, it } from 'vitest';

import { generateClassifyPrompt } from './classify-prompt.js';

const categoryGroups: CategoryGroupEntity[] = [
  {
    id: 'group1',
    name: 'Food',
    categories: [
      { id: 'cat1', name: 'Groceries', group: 'group1' },
      { id: 'cat2', name: 'Restaurants', group: 'group1' },
    ],
  },
];

const payees: PayeeEntity[] = [{ id: 'payee1', name: 'Supermarket ABC' }];

const baseTx: TransactionEntity = {
  id: 'tx1',
  account: 'acc1',
  date: '2024-01-15',
  amount: -5000,
  payee: 'payee1',
  imported_payee: 'SUPERMARKET ABC',
  category: undefined,
  transfer_id: undefined,
  notes: 'weekly groceries',
  cleared: true,
  reconciled: false,
};

describe('generateClassifyPrompt', () => {
  it('includes absolute amount and Outcome type for negative amount', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).toContain('* Amount: 5000');
    expect(prompt).toContain('* Type: Outcome');
  });

  it('includes Income type for positive amount', () => {
    const tx = { ...baseTx, amount: 3000 };
    const prompt = generateClassifyPrompt(categoryGroups, tx, payees, []);
    expect(prompt).toContain('* Amount: 3000');
    expect(prompt).toContain('* Type: Income');
  });

  it('resolves payee UUID to name', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).toContain('* Payee: Supermarket ABC');
  });

  it('falls back to imported_payee when payee UUID not resolved', () => {
    const tx = { ...baseTx, payee: 'unknown-uuid' };
    const prompt = generateClassifyPrompt(categoryGroups, tx, payees, []);
    expect(prompt).toContain('* Payee: SUPERMARKET ABC');
  });

  it('includes description when notes is non-empty', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).toContain('* Description: weekly groceries');
  });

  it('omits description line when notes is empty', () => {
    const tx = { ...baseTx, notes: '' };
    const prompt = generateClassifyPrompt(categoryGroups, tx, payees, []);
    expect(prompt).not.toContain('* Description:');
  });

  it('includes date when present', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).toContain('* Date: 2024-01-15');
  });

  it('lists category groups with GROUP header and nested categories', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).toContain('GROUP: Food (ID: "group1")');
    expect(prompt).toContain('* Groceries (ID: "cat1")');
    expect(prompt).toContain('* Restaurants (ID: "cat2")');
  });

  it('omits Existing Rules section when rules array is empty', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).not.toContain('Existing Rules:');
  });

  it('renders rules section when rules have a resolved category action', () => {
    const rules: RuleEntity[] = [
      {
        id: 'rule1',
        stage: null,
        conditionsOp: 'and',
        conditions: [
          {
            field: 'imported_payee',
            op: 'contains',
            value: 'SUPERMARKET',
            type: 'string',
          },
        ],
        actions: [{ field: 'category', op: 'set', value: 'cat1' }],
      },
    ];
    const prompt = generateClassifyPrompt(
      categoryGroups,
      baseTx,
      payees,
      rules,
    );
    expect(prompt).toContain('Existing Rules:');
    expect(prompt).toContain('Groceries');
    expect(prompt).toContain('imported_payee contains SUPERMARKET');
  });

  it('includes JSON response instructions', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).toContain(
      'IMPORTANT: You MUST respond with ONLY a valid JSON object',
    );
    expect(prompt).toContain('"type": "existing"|"new"|"rule"');
  });

  it('does not include web search tool section', () => {
    const prompt = generateClassifyPrompt(categoryGroups, baseTx, payees, []);
    expect(prompt).not.toContain('web search tool');
  });
});
