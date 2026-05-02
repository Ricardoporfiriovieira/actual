import type { TransactionEntity } from '@actual-app/core/types/models/transaction';
import { describe, expect, it } from 'vitest';

import { TransactionFilterer } from './transaction-filterer.js';

const base: TransactionEntity = {
  id: 'tx1',
  account: 'acc1',
  date: '2024-01-15',
  amount: -5000,
  payee: 'payee1',
  imported_payee: 'Some Store',
  category: undefined,
  transfer_id: undefined,
  is_parent: false,
  starting_balance_flag: false,
  notes: '',
  cleared: true,
  reconciled: false,
};

describe('TransactionFilterer', () => {
  const filterer = new TransactionFilterer();

  it('returns empty array for empty input', () => {
    expect(filterer.filter([])).toEqual([]);
  });

  it('excludes transactions with transfer_id set (FILT-01)', () => {
    const tx = { ...base, transfer_id: 'other-tx-id' };
    expect(filterer.filter([tx])).toHaveLength(0);
  });

  it('excludes transactions with starting_balance_flag (FILT-01)', () => {
    const tx = { ...base, starting_balance_flag: true };
    expect(filterer.filter([tx])).toHaveLength(0);
  });

  it('excludes transactions with null payee and null imported_payee (FILT-01)', () => {
    const tx = { ...base, payee: undefined, imported_payee: undefined };
    expect(filterer.filter([tx])).toHaveLength(0);
  });

  it('excludes transactions with empty string payee and empty imported_payee (FILT-01)', () => {
    const tx = { ...base, payee: undefined, imported_payee: '' };
    expect(filterer.filter([tx])).toHaveLength(0);
  });

  it('includes transaction with only imported_payee set', () => {
    const tx = { ...base, payee: undefined, imported_payee: 'Store Name' };
    expect(filterer.filter([tx])).toHaveLength(1);
  });

  it('excludes parent split transactions (FILT-01)', () => {
    const tx = { ...base, is_parent: true };
    expect(filterer.filter([tx])).toHaveLength(0);
  });

  it('excludes transactions tagged #actual-ai-miss (FILT-02)', () => {
    const tx = { ...base, notes: 'grocery #actual-ai-miss' };
    expect(filterer.filter([tx])).toHaveLength(0);
  });

  it('includes transactions without #actual-ai-miss tag', () => {
    const tx = { ...base, notes: 'some notes' };
    expect(filterer.filter([tx])).toHaveLength(1);
  });

  it('does not filter based on account id (no off-budget check)', () => {
    const tx = { ...base, account: 'any-account-id' };
    expect(filterer.filter([tx])).toHaveLength(1);
  });

  it('returns all eligible transactions from a mixed list', () => {
    const eligible = { ...base, id: 'tx-ok' };
    const transfer = { ...base, id: 'tx-transfer', transfer_id: 'other' };
    const missed = { ...base, id: 'tx-missed', notes: '#actual-ai-miss' };
    const result = filterer.filter([eligible, transfer, missed]);
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('tx-ok');
  });
});
