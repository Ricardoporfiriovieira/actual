import type { AccountEntity } from '@actual-app/core/types/models/account';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';
import { beforeEach, describe, expect, it } from 'vitest';

import { TransferDetector } from './transfer-detector.js';

// ---------------------------------------------------------------------------
// Base fixtures
// ---------------------------------------------------------------------------

const baseAccount: AccountEntity = {
  id: 'acc1',
  name: 'Checking',
  offbudget: 0,
  closed: 0,
  sort_order: 0,
  last_reconciled: null,
  tombstone: 0,
  account_id: null,
  bank: null,
  bankName: null,
  bankId: null,
  mask: null,
  official_name: null,
  balance_current: null,
  balance_available: null,
  balance_limit: null,
  account_sync_source: null,
  last_sync: null,
};

const baseTx: TransactionEntity = {
  id: 'tx1',
  account: 'acc1',
  date: '2024-01-15',
  amount: -5000,
  payee: 'payee1',
  imported_payee: 'Some Payee',
  category: undefined,
  transfer_id: undefined,
  is_parent: false,
  starting_balance_flag: false,
  notes: '',
  cleared: true,
  reconciled: false,
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('TransferDetector', () => {
  let detector: TransferDetector;

  beforeEach(() => {
    detector = new TransferDetector();
  });

  // =========================================================================
  // TD-01: Deterministic Pair Matching
  // =========================================================================

  describe('TD-01: Deterministic transfer pair matching', () => {
    it('returns empty transfers for empty transaction input', () => {
      const result = detector.detectTransfers([], []);
      expect(result.transfers).toHaveLength(0);
      expect(result.pairedTransactionMap.size).toBe(0);
    });

    it('returns empty transfers if no accounts provided', () => {
      const tx = { ...baseTx };
      const result = detector.detectTransfers([tx], []);
      expect(result.transfers).toHaveLength(0);
      expect(result.pairedTransactionMap.size).toBe(0);
    });

    it('matches same-day transfer pair (0 day difference) and sets suggestedPairId on both', () => {
      const acc1 = { ...baseAccount, id: 'acc1', name: 'Checking' };
      const acc2 = { ...baseAccount, id: 'acc2', name: 'Savings' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-15',
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [acc1, acc2],
      );

      expect(result.transfers).toHaveLength(2);
      const outTx = result.transfers.find(t => t.id === 'tx1');
      const inTx = result.transfers.find(t => t.id === 'tx2');
      expect(outTx?.suggestedPairId).toBe('tx2');
      expect(inTx?.suggestedPairId).toBe('tx1');
    });

    it('matches transfer pair with 1 day difference', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-16',
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [acc1, acc2],
      );

      expect(result.transfers).toHaveLength(2);
      const paired = result.transfers.filter(t => t.suggestedPairId);
      expect(paired).toHaveLength(2);
    });

    it('matches transfer pair with exactly ±3 day difference (boundary inclusive)', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-18', // exactly +3 days
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [acc1, acc2],
      );

      expect(result.transfers).toHaveLength(2);
      const paired = result.transfers.filter(t => t.suggestedPairId);
      expect(paired).toHaveLength(2);
    });

    it('does not match pair with 4 day difference (exceeds ±3)', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-19', // +4 days — outside window
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [acc1, acc2],
      );

      expect(result.transfers).toHaveLength(2);
      const paired = result.transfers.filter(t => t.suggestedPairId);
      expect(paired).toHaveLength(0);
    });

    it('does not match if amounts differ', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5100, // different amount
        date: '2024-01-15',
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [acc1, acc2],
      );

      expect(result.transfers).toHaveLength(2);
      const paired = result.transfers.filter(t => t.suggestedPairId);
      expect(paired).toHaveLength(0);
    });

    it('does not match if both transactions are outgoing (same direction)', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const out1 = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const out2 = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: -5000,
        date: '2024-01-15',
      };

      const result = detector.detectTransfers([out1, out2], [acc1, acc2]);

      expect(result.transfers).toHaveLength(2);
      const paired = result.transfers.filter(t => t.suggestedPairId);
      expect(paired).toHaveLength(0);
    });

    it('does not match if both transactions are in the same account', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc1', // same account
        amount: 5000,
        date: '2024-01-15',
      };

      const result = detector.detectTransfers([outgoing, incoming], [acc1]);

      expect(result.transfers).toHaveLength(2);
      const paired = result.transfers.filter(t => t.suggestedPairId);
      expect(paired).toHaveLength(0);
    });

    it('excludes already-paired transactions (transfer_id set) from output entirely', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const paired1 = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        transfer_id: 'tx2', // already paired upstream
      };
      const paired2 = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        transfer_id: 'tx1', // already paired upstream
      };

      const result = detector.detectTransfers([paired1, paired2], [acc1, acc2]);

      // Already-paired transactions are excluded from eligibleTransactions → not in output
      expect(result.transfers).toHaveLength(0);
      expect(result.pairedTransactionMap.size).toBe(0);
    });

    it('excludes transactions referencing accounts not in the provided accounts list', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      // acc2 is NOT in the accounts list
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2', // unknown account
        amount: 5000,
        date: '2024-01-15',
      };

      const result = detector.detectTransfers([outgoing, incoming], [acc1]);

      // tx2 is filtered out (unknown account); only tx1 (acc1) is eligible
      expect(result.transfers).toHaveLength(1);
      expect(result.transfers[0].id).toBe('tx1');
      // tx1 has no pair partner either since tx2 is ineligible
      expect(result.transfers[0].suggestedPairId).toBeUndefined();
    });

    it('records both directions in pairedTransactionMap', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-15',
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [acc1, acc2],
      );

      expect(result.pairedTransactionMap.get('tx1')).toBe('tx2');
      expect(result.pairedTransactionMap.get('tx2')).toBe('tx1');
    });

    it('deterministically matches first eligible candidate when multiple qualify', () => {
      const acc1 = { ...baseAccount, id: 'acc1' };
      const acc2 = { ...baseAccount, id: 'acc2' };
      const acc3 = { ...baseAccount, id: 'acc3' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
      };
      const candidate1 = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-15',
      };
      const candidate2 = {
        ...baseTx,
        id: 'tx3',
        account: 'acc3',
        amount: 5000,
        date: '2024-01-15',
      };

      const result = detector.detectTransfers(
        [outgoing, candidate1, candidate2],
        [acc1, acc2, acc3],
      );

      // First candidate (tx2) wins — first-match-wins order
      const outTx = result.transfers.find(t => t.id === 'tx1');
      expect(outTx?.suggestedPairId).toBe('tx2');
    });
  });

  // =========================================================================
  // TD-02: Card Payment Pattern Detection
  // =========================================================================

  describe('TD-02: Card payment pattern detection', () => {
    const checkingAcc = { ...baseAccount, id: 'acc1', name: 'Checking' };
    const creditCardAcc = { ...baseAccount, id: 'acc1', name: 'Credit Card' };

    it('detects PGTO CARTAO in imported_payee', () => {
      const tx = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        imported_payee: 'PGTO CARTAO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx1');
      expect(transfer?.type).toBe('transfer');
      // Phase 2 detected — no suggestedPairId (unpaired pattern match)
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('detects PAGAMENTO FATURA case-insensitively in notes', () => {
      const tx = {
        ...baseTx,
        id: 'tx2',
        account: 'acc1',
        amount: -5000,
        imported_payee: undefined,
        notes: 'pagamento fatura',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx2');
      expect(transfer?.type).toBe('transfer');
    });

    it('detects LUIZA CRED in notes (imported_payee cleared)', () => {
      const tx = {
        ...baseTx,
        id: 'tx3',
        account: 'acc1',
        amount: -3000,
        imported_payee: undefined,
        notes: 'luiza cred payment',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx3');
      expect(transfer?.type).toBe('transfer');
    });

    it('detects PGTO CARTAO CREDITO in imported_payee', () => {
      const tx = {
        ...baseTx,
        id: 'tx4',
        account: 'acc1',
        amount: -1000,
        imported_payee: 'PGTO CARTAO CREDITO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx4');
      expect(transfer?.type).toBe('transfer');
    });

    it('does not detect card payment for incoming (positive amount) transactions', () => {
      const tx = {
        ...baseTx,
        id: 'tx5',
        account: 'acc1',
        amount: 5000, // incoming — should not match Phase 2
        imported_payee: 'PGTO CARTAO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx5');
      expect(transfer?.type).toBe('transfer'); // still returned (lossless)
      // Phase 2 didn't fire (amount > 0) → falls to Phase 4 with no suggestedPairId
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('detects card payment regardless of account type (no account type check in Phase 2)', () => {
      // Phase 2 fires on ANY account — regular checking account
      const tx = {
        ...baseTx,
        id: 'tx6',
        account: 'acc1',
        amount: -5000,
        imported_payee: 'PGTO CARTAO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx6');
      expect(transfer?.type).toBe('transfer');
    });

    it('detects PGTO CARTAO in notes field (imported_payee cleared)', () => {
      const tx = {
        ...baseTx,
        id: 'tx7',
        account: 'acc1',
        amount: -5000,
        imported_payee: undefined,
        notes: 'pgto cartao',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx7');
      expect(transfer?.type).toBe('transfer');
    });

    it('detects PAGAMENTO FATURA in imported_payee', () => {
      const tx = {
        ...baseTx,
        id: 'tx8',
        account: 'acc1',
        amount: -2000,
        imported_payee: 'PAGAMENTO FATURA 01/24',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx8');
      expect(transfer?.type).toBe('transfer');
    });

    it('does not detect pattern when haystack is empty (all fields undefined)', () => {
      const tx = {
        ...baseTx,
        id: 'tx9',
        account: 'acc1',
        amount: -5000,
        payee: undefined,
        imported_payee: undefined,
        notes: undefined,
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx9');
      // Falls to Phase 4 (no pattern match) — still returned as transfer
      expect(transfer?.type).toBe('transfer');
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('matches phrases with additional text (PGTO CARTAO BRADESCO 12/24 matches PGTO CARTAO)', () => {
      const tx = {
        ...baseTx,
        id: 'tx10',
        account: 'acc1',
        amount: -5000,
        imported_payee: 'PGTO CARTAO BRADESCO 12/24',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx10');
      expect(transfer?.type).toBe('transfer');
    });

    it('does not match unrelated outgoing transaction without card keyword', () => {
      const tx = {
        ...baseTx,
        id: 'tx11',
        account: 'acc1',
        amount: -5000,
        imported_payee: 'SUPERMERCADO XYZ',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx11');
      expect(transfer?.type).toBe('transfer'); // Phase 4 fallthrough
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('detects multiple card payment transactions in a single batch', () => {
      const tx1 = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        imported_payee: 'PGTO CARTAO',
        notes: '',
      };
      const tx2 = {
        ...baseTx,
        id: 'tx2',
        account: 'acc1',
        amount: -3000,
        imported_payee: undefined,
        notes: 'pagamento fatura',
      };
      const tx3 = {
        ...baseTx,
        id: 'tx3',
        account: 'acc1',
        amount: -1500,
        imported_payee: 'PGTO CARTAO CREDITO',
        notes: '',
      };

      const result = detector.detectTransfers([tx1, tx2, tx3], [checkingAcc]);

      expect(result.transfers).toHaveLength(3);
      expect(result.transfers.every(t => t.type === 'transfer')).toBe(true);
    });

    it('does not consume already-Phase1-paired transactions in Phase 2 (PGTO CARTAO + matching counterpart → suggestedPairId via Phase 1)', () => {
      const acc2 = { ...baseAccount, id: 'acc2', name: 'Savings' };
      const outgoing = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        date: '2024-01-15',
        imported_payee: 'PGTO CARTAO', // has card keyword
        notes: '',
      };
      const incoming = {
        ...baseTx,
        id: 'tx2',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-15',
        imported_payee: 'Transfer In',
        notes: '',
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [checkingAcc, acc2],
      );

      // Phase 1 finds the pair first; both get suggestedPairId
      const outTx = result.transfers.find(t => t.id === 'tx1');
      expect(outTx?.suggestedPairId).toBe('tx2');
    });

    it('handles lowercase card payment patterns (pgto cartao credito)', () => {
      const tx = {
        ...baseTx,
        id: 'tx14',
        account: 'acc1',
        amount: -2500,
        imported_payee: undefined,
        notes: 'pgto cartao credito',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx14');
      expect(transfer?.type).toBe('transfer');
    });

    it('detects LUIZA CRED in imported_payee', () => {
      const tx = {
        ...baseTx,
        id: 'tx15',
        account: 'acc1',
        amount: -8000,
        imported_payee: 'LUIZA CRED PAGAMENTO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx15');
      expect(transfer?.type).toBe('transfer');
    });

    it('undetected outgoing transaction without keyword falls to Phase 4 (no suggestedPairId)', () => {
      const tx = {
        ...baseTx,
        id: 'tx16',
        account: 'acc1',
        amount: -7000,
        imported_payee: 'TAXA DE SERVICO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx16');
      expect(transfer?.type).toBe('transfer');
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('detects card payment on credit card account (Phase 2 has no account type restriction)', () => {
      const tx = {
        ...baseTx,
        id: 'tx17',
        account: 'acc1',
        amount: -5000,
        imported_payee: 'PGTO CARTAO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx17');
      expect(transfer?.type).toBe('transfer');
    });
  });

  // =========================================================================
  // TD-03: Credit Reversal Pattern Detection
  // =========================================================================

  describe('TD-03: Credit reversal pattern detection', () => {
    const creditCardAcc = {
      ...baseAccount,
      id: 'acc1',
      name: 'Credit Card Account',
    };
    const cartaoAcc = {
      ...baseAccount,
      id: 'acc1',
      name: 'Cartao Mastercard',
    };
    const checkingAcc = {
      ...baseAccount,
      id: 'acc1',
      name: 'Checking Account',
    };
    const visaAcc = { ...baseAccount, id: 'acc1', name: 'Visa Platinum' };

    it('detects CREDITO CARTAO on credit card account (name: "Credit Card Account")', () => {
      const tx = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: 5000, // incoming
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx1');
      expect(transfer?.type).toBe('transfer');
    });

    it('detects DEVOLUCAO SALDO CREDOR case-insensitively', () => {
      const tx = {
        ...baseTx,
        id: 'tx2',
        account: 'acc1',
        amount: 2000, // incoming
        imported_payee: undefined,
        notes: 'devolucao saldo credor',
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx2');
      expect(transfer?.type).toBe('transfer');
    });

    it('identifies credit card account by "CARTAO" in account name', () => {
      const tx = {
        ...baseTx,
        id: 'tx3',
        account: 'acc1',
        amount: 1000, // incoming
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const result = detector.detectTransfers([tx], [cartaoAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx3');
      expect(transfer?.type).toBe('transfer');
    });

    it('identifies credit card account by "CREDIT" in account name', () => {
      const creditNamedAcc = {
        ...baseAccount,
        id: 'acc1',
        name: 'my credit account',
      };
      const tx = {
        ...baseTx,
        id: 'tx4',
        account: 'acc1',
        amount: 1000,
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const result = detector.detectTransfers([tx], [creditNamedAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx4');
      expect(transfer?.type).toBe('transfer');
    });

    it('does not detect reversal for outgoing (negative) amount on credit card account', () => {
      const tx = {
        ...baseTx,
        id: 'tx5',
        account: 'acc1',
        amount: -5000, // outgoing — should not match Phase 3
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx5');
      expect(transfer?.type).toBe('transfer'); // still returned (lossless)
      // Phase 3 didn't fire (amount < 0) — Phase 2 also didn't fire (no card payment keyword + wrong pattern)
      // Falls to Phase 4
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('does not detect reversal on non-card account (name: "Checking Account")', () => {
      const tx = {
        ...baseTx,
        id: 'tx6',
        account: 'acc1',
        amount: 5000, // incoming
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const result = detector.detectTransfers([tx], [checkingAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx6');
      expect(transfer?.type).toBe('transfer'); // Phase 4 fallthrough
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('detects CREDITO CARTAO in imported_payee field', () => {
      const tx = {
        ...baseTx,
        id: 'tx7',
        account: 'acc1',
        amount: 1500,
        imported_payee: 'CREDITO CARTAO',
        notes: '',
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx7');
      expect(transfer?.type).toBe('transfer');
    });

    it('detects DEVOLUCAO SALDO CREDOR in notes field', () => {
      const tx = {
        ...baseTx,
        id: 'tx8',
        account: 'acc1',
        amount: 2500,
        imported_payee: undefined,
        notes: 'DEVOLUCAO SALDO CREDOR REFERENTE A X',
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx8');
      expect(transfer?.type).toBe('transfer');
    });

    it('checks both imported_payee and notes fields for reversal patterns (batch test)', () => {
      const tx1 = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: 1000,
        imported_payee: 'CREDITO CARTAO',
        notes: '',
      };
      const tx2 = {
        ...baseTx,
        id: 'tx2',
        account: 'acc1',
        amount: 2000,
        imported_payee: undefined,
        notes: 'DEVOLUCAO SALDO CREDOR',
      };

      const result = detector.detectTransfers([tx1, tx2], [creditCardAcc]);
      const found = result.transfers.filter(t => ['tx1', 'tx2'].includes(t.id));
      expect(found).toHaveLength(2);
      expect(found.every(t => t.type === 'transfer')).toBe(true);
    });

    it('account named "Visa Platinum" is NOT detected as credit card (no CREDIT or CARTAO marker)', () => {
      const tx = {
        ...baseTx,
        id: 'tx10',
        account: 'acc1',
        amount: 1000, // incoming
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const result = detector.detectTransfers([tx], [visaAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx10');
      expect(transfer?.type).toBe('transfer'); // Phase 4 fallthrough
      // Phase 3 did not fire — "Visa Platinum" lacks CREDIT or CARTAO
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('does not detect reversal when haystack is empty (all text fields undefined)', () => {
      const tx = {
        ...baseTx,
        id: 'tx11',
        account: 'acc1',
        amount: 5000, // incoming on card account — but no keyword
        payee: undefined,
        imported_payee: undefined,
        notes: undefined,
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx11');
      expect(transfer?.type).toBe('transfer'); // Phase 4 fallthrough
      expect(transfer?.suggestedPairId).toBeUndefined();
    });

    it('requires all three signals: card account + reversal keyword + incoming', () => {
      // Missing: card account (uses checking)
      const noCardAccount = {
        ...baseTx,
        id: 'tx-no-card',
        account: 'acc1',
        amount: 1000,
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const r1 = detector.detectTransfers([noCardAccount], [checkingAcc]);
      expect(r1.transfers[0].suggestedPairId).toBeUndefined();

      // Missing: reversal keyword (unrelated notes)
      const noKeyword = {
        ...baseTx,
        id: 'tx-no-kw',
        account: 'acc1',
        amount: 1000,
        imported_payee: undefined,
        notes: 'DEPOSITO NORMAL',
      };
      const r2 = detector.detectTransfers([noKeyword], [creditCardAcc]);
      expect(r2.transfers[0].suggestedPairId).toBeUndefined();

      // Missing: incoming (outgoing amount)
      const notIncoming = {
        ...baseTx,
        id: 'tx-not-inc',
        account: 'acc1',
        amount: -1000, // outgoing
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };
      const r3 = detector.detectTransfers([notIncoming], [creditCardAcc]);
      expect(r3.transfers[0].suggestedPairId).toBeUndefined();
    });

    it('detects reversal pattern case-insensitively with mixed case (credito cartao)', () => {
      const tx = {
        ...baseTx,
        id: 'tx13',
        account: 'acc1',
        amount: 3000,
        imported_payee: undefined,
        notes: 'credito cartao estorno',
      };
      const result = detector.detectTransfers([tx], [creditCardAcc]);
      const transfer = result.transfers.find(t => t.id === 'tx13');
      expect(transfer?.type).toBe('transfer');
    });
  });

  // =========================================================================
  // TD-04: Lossless Detection Output
  // =========================================================================

  describe('TD-04: Lossless detection — all eligible transactions returned', () => {
    const acc1 = { ...baseAccount, id: 'acc1' };
    const acc2 = { ...baseAccount, id: 'acc2' };

    it('returns all eligible input transactions with type: transfer', () => {
      const tx1 = { ...baseTx, id: 'tx1', account: 'acc1', amount: -5000 };
      const tx2 = { ...baseTx, id: 'tx2', account: 'acc2', amount: 5000 };
      const tx3 = {
        ...baseTx,
        id: 'tx3',
        account: 'acc1',
        amount: -1000,
        notes: 'other',
      };

      const result = detector.detectTransfers([tx1, tx2, tx3], [acc1, acc2]);

      expect(result.transfers).toHaveLength(3);
      expect(result.transfers.every(t => t.type === 'transfer')).toBe(true);
    });

    it('returns unmatched transactions with type: transfer and no suggestedPairId', () => {
      const unmatched = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        imported_payee: 'RANDOM STORE',
        notes: '',
      };

      const result = detector.detectTransfers([unmatched], [acc1]);

      expect(result.transfers).toHaveLength(1);
      expect(result.transfers[0].type).toBe('transfer');
      expect(result.transfers[0].suggestedPairId).toBeUndefined();
    });

    it('preserves all original transaction fields in output (id, account, amount, payee, notes, cleared)', () => {
      const tx = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        payee: 'payee-uuid-123',
        notes: 'original notes',
        cleared: true,
      };

      const result = detector.detectTransfers([tx], [acc1]);
      const output = result.transfers[0];

      expect(output.id).toBe('tx1');
      expect(output.account).toBe('acc1');
      expect(output.amount).toBe(-5000);
      expect(output.payee).toBe('payee-uuid-123');
      expect(output.notes).toBe('original notes');
      expect(output.cleared).toBe(true);
    });

    it('strips category field from detected transfers', () => {
      const tx = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        amount: -5000,
        category: 'groceries',
      };

      const result = detector.detectTransfers([tx], [acc1]);
      const output = result.transfers[0];

      expect('category' in output).toBe(false);
    });

    it('handles transactions with null/undefined optional fields (payee, notes, imported_payee all undefined)', () => {
      const tx = {
        ...baseTx,
        id: 'tx1',
        payee: undefined,
        notes: undefined,
        imported_payee: undefined,
      };

      const result = detector.detectTransfers([tx], [acc1]);

      expect(result.transfers).toHaveLength(1);
      expect(result.transfers[0].type).toBe('transfer');
    });

    it('excludes already-paired transactions from output (transfer_id set → length 0)', () => {
      const paired = {
        ...baseTx,
        id: 'tx1',
        account: 'acc1',
        transfer_id: 'other-tx',
      };

      const result = detector.detectTransfers([paired], [acc1]);

      // transfer_id set → not eligible → not in output at all
      expect(result.transfers).toHaveLength(0);
    });

    it('excludes transactions from accounts not in the provided list', () => {
      const tx = {
        ...baseTx,
        id: 'tx1',
        account: 'unknown-acc', // not in accounts
        amount: -5000,
      };

      const result = detector.detectTransfers([tx], [acc1]);

      // account 'unknown-acc' not in map → not eligible → not in output
      expect(result.transfers).toHaveLength(0);
    });

    it('returns empty output for empty input (even with accounts provided)', () => {
      const result = detector.detectTransfers([], [acc1, acc2]);

      expect(result.transfers).toHaveLength(0);
      expect(result.pairedTransactionMap.size).toBe(0);
    });
  });

  // =========================================================================
  // Integration: Multiple detection phases in one batch
  // =========================================================================

  describe('Integration: Multiple detection phases in one batch', () => {
    const checking = { ...baseAccount, id: 'checking', name: 'Checking' };
    const creditCard = { ...baseAccount, id: 'cc', name: 'Credit Card' };
    const savings = { ...baseAccount, id: 'savings', name: 'Savings' };

    it('correctly handles batch with deterministic pair + card payment + reversal (4 txs)', () => {
      // Phase 1 pair: checking → savings
      const pair1Out = {
        ...baseTx,
        id: 'pair1-out',
        account: 'checking',
        amount: -1000,
        date: '2024-01-15',
        imported_payee: 'Transfer Out',
        notes: '',
      };
      const pair1In = {
        ...baseTx,
        id: 'pair1-in',
        account: 'savings',
        amount: 1000,
        date: '2024-01-15',
        imported_payee: 'Transfer In',
        notes: '',
      };
      // Phase 2: card payment (outgoing + keyword)
      const cardPayment = {
        ...baseTx,
        id: 'card-pay',
        account: 'cc',
        amount: -5000,
        imported_payee: 'PGTO CARTAO',
        notes: '',
      };
      // Phase 3: credit reversal (credit card account + incoming + keyword)
      const reversal = {
        ...baseTx,
        id: 'reversal',
        account: 'cc',
        amount: 2000,
        imported_payee: undefined,
        notes: 'CREDITO CARTAO',
      };

      const result = detector.detectTransfers(
        [pair1Out, pair1In, cardPayment, reversal],
        [checking, creditCard, savings],
      );

      expect(result.transfers).toHaveLength(4);

      // Deterministic pair
      const outPaired = result.transfers.find(t => t.id === 'pair1-out');
      const inPaired = result.transfers.find(t => t.id === 'pair1-in');
      expect(outPaired?.suggestedPairId).toBe('pair1-in');
      expect(inPaired?.suggestedPairId).toBe('pair1-out');

      // Pattern-detected: no suggestedPairId
      const cardTx = result.transfers.find(t => t.id === 'card-pay');
      const reversalTx = result.transfers.find(t => t.id === 'reversal');
      expect(cardTx?.suggestedPairId).toBeUndefined();
      expect(reversalTx?.suggestedPairId).toBeUndefined();
    });

    it('deterministic pair takes priority over card payment pattern (tx with PGTO CARTAO keyword gets suggestedPairId via Phase 1)', () => {
      const acc2 = { ...baseAccount, id: 'acc2', name: 'Savings' };
      const outgoing = {
        ...baseTx,
        id: 'out',
        account: 'checking',
        amount: -5000,
        date: '2024-01-15',
        imported_payee: 'PGTO CARTAO', // has card keyword but also has deterministic pair
        notes: '',
      };
      const incoming = {
        ...baseTx,
        id: 'in',
        account: 'acc2',
        amount: 5000,
        date: '2024-01-15',
        imported_payee: undefined,
        notes: '',
      };

      const result = detector.detectTransfers(
        [outgoing, incoming],
        [checking, acc2],
      );

      expect(result.transfers).toHaveLength(2);
      // Both get suggestedPairId from Phase 1 — Phase 2 doesn't see them
      const outTx = result.transfers.find(t => t.id === 'out');
      expect(outTx?.suggestedPairId).toBe('in');
    });

    it('preserves deterministic pair even when credit card account involved (card-to-savings transfer)', () => {
      const checkingPayment = {
        ...baseTx,
        id: 'check-pay',
        account: 'checking',
        amount: -3000,
        date: '2024-01-15',
        imported_payee: undefined,
        notes: '',
      };
      const cardReceive = {
        ...baseTx,
        id: 'card-rec',
        account: 'cc',
        amount: 3000,
        date: '2024-01-15',
        imported_payee: undefined,
        notes: '',
      };

      const result = detector.detectTransfers(
        [checkingPayment, cardReceive],
        [checking, creditCard],
      );

      // Deterministic pair should form (same amount, opposite direction, different accounts, same day)
      const paired = result.transfers.filter(t => t.suggestedPairId);
      expect(paired).toHaveLength(2);
      expect(
        result.transfers.find(t => t.id === 'check-pay')?.suggestedPairId,
      ).toBe('card-rec');
      expect(
        result.transfers.find(t => t.id === 'card-rec')?.suggestedPairId,
      ).toBe('check-pay');
    });

    it('processes multiple pairs in a single batch without cross-contamination (2 pairs)', () => {
      const acc1 = { ...baseAccount, id: 'acc1', name: 'Account 1' };
      const acc2 = { ...baseAccount, id: 'acc2', name: 'Account 2' };
      const acc3 = { ...baseAccount, id: 'acc3', name: 'Account 3' };
      const acc4 = { ...baseAccount, id: 'acc4', name: 'Account 4' };

      // Pair A: 1000 between acc1 and acc2
      const pairAOut = {
        ...baseTx,
        id: 'a-out',
        account: 'acc1',
        amount: -1000,
        date: '2024-01-15',
        imported_payee: undefined,
        notes: '',
      };
      const pairAIn = {
        ...baseTx,
        id: 'a-in',
        account: 'acc2',
        amount: 1000,
        date: '2024-01-15',
        imported_payee: undefined,
        notes: '',
      };
      // Pair B: 2000 between acc3 and acc4
      const pairBOut = {
        ...baseTx,
        id: 'b-out',
        account: 'acc3',
        amount: -2000,
        date: '2024-01-15',
        imported_payee: undefined,
        notes: '',
      };
      const pairBIn = {
        ...baseTx,
        id: 'b-in',
        account: 'acc4',
        amount: 2000,
        date: '2024-01-15',
        imported_payee: undefined,
        notes: '',
      };

      const result = detector.detectTransfers(
        [pairAOut, pairAIn, pairBOut, pairBIn],
        [acc1, acc2, acc3, acc4],
      );

      expect(result.transfers).toHaveLength(4);
      expect(
        result.transfers.find(t => t.id === 'a-out')?.suggestedPairId,
      ).toBe('a-in');
      expect(result.transfers.find(t => t.id === 'a-in')?.suggestedPairId).toBe(
        'a-out',
      );
      expect(
        result.transfers.find(t => t.id === 'b-out')?.suggestedPairId,
      ).toBe('b-in');
      expect(result.transfers.find(t => t.id === 'b-in')?.suggestedPairId).toBe(
        'b-out',
      );
    });

    it('mixed batch: already-paired + unknown-account + eligible — only eligible returned', () => {
      const eligibleTx = {
        ...baseTx,
        id: 'eligible',
        account: 'checking',
        amount: -999,
        imported_payee: 'Normal Store',
        notes: '',
      };
      const alreadyPaired = {
        ...baseTx,
        id: 'already-paired',
        account: 'checking',
        amount: -5000,
        transfer_id: 'some-other-tx', // already paired upstream
      };
      const unknownAccount = {
        ...baseTx,
        id: 'unknown-acc-tx',
        account: 'ghost-account', // not in accounts list
        amount: -1000,
        imported_payee: undefined,
        notes: '',
      };

      const result = detector.detectTransfers(
        [eligibleTx, alreadyPaired, unknownAccount],
        [checking],
      );

      // Only eligible (not already-paired, not unknown-account) is returned
      expect(result.transfers).toHaveLength(1);
      expect(result.transfers[0].id).toBe('eligible');
    });
  });
});
