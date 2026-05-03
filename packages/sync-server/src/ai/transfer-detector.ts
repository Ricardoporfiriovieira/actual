import type { AccountEntity } from '@actual-app/core/types/models/account';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';

/**
 * A transaction the detector has classified as a transfer (paired or unpaired).
 *
 * Per TD-04 (lossless detection), every input transaction is returned in the
 * detection output with `type: 'transfer'`. Pairing is signalled via the
 * optional `suggestedPairId` — when present, it points to the matching
 * transaction's id.
 */
export type DetectedTransfer = Omit<TransactionEntity, 'category'> & {
  type: 'transfer';
  suggestedPairId?: string;
};

/**
 * Result of running the transfer detector over a batch of transactions.
 *
 * - `transfers`: every input transaction, marked as a transfer (paired or not)
 * - `pairedTransactionMap`: bidirectional map from transaction id to its pair id
 *   (only contains entries for transactions that were successfully paired)
 */
export type TransferDetectionResult = {
  transfers: DetectedTransfer[];
  pairedTransactionMap: Map<string, string>;
};

const DEFAULT_DATE_WINDOW_DAYS = 3;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Brazilian card payment keywords (TD-02).
 *
 * Detected on `payee`, `imported_payee`, or `notes` fields, case-insensitive.
 * Card payments are outgoing transfers from a bank account to a credit card
 * account; in many Pluggy.ai feeds they arrive un-paired (the credit card side
 * lives in a different statement) so they will not match the deterministic
 * amount/date pair-matching pass and must be caught here.
 */
const CARD_PAYMENT_PATTERNS = [
  'PGTO CARTAO',
  'PAGAMENTO FATURA',
  'LUIZA CRED',
  'PGTO CARTAO CREDITO',
] as const;

/**
 * Brazilian credit reversal keywords (TD-03).
 *
 * Detected on the same payee/notes fields as card payments, but only meaningful
 * when the transaction lands on a credit card account (refunds, reversals, and
 * credit balance returns flow through the card itself, not the funding bank).
 */
const CREDIT_REVERSAL_PATTERNS = [
  'CREDITO CARTAO',
  'DEVOLUCAO SALDO CREDOR',
] as const;

/**
 * Heuristic markers used to identify a credit-card account by name (TD-03).
 *
 * Brazilian budget setups generally name card accounts with "Cartão", "Crédito",
 * or English equivalents; lowercase comparison is intentional because the names
 * are user-supplied. False positives are constrained downstream by also
 * requiring an incoming amount and a reversal-keyword match.
 */
const CREDIT_CARD_ACCOUNT_NAME_MARKERS = ['CREDIT', 'CARTAO'] as const;

/**
 * TransferDetector — deterministic + pattern-based transfer detector.
 *
 * Implements:
 *
 *   - TD-01 deterministic pair matching (same absolute amount, dates within
 *     ±3 days, opposite directions, different owned accounts)
 *   - TD-02 card payment pattern detection (Brazilian credit card payment
 *     keywords on the outgoing side)
 *   - TD-03 credit reversal pattern detection (Brazilian refund/reversal
 *     keywords incoming on credit card accounts)
 *   - TD-04 lossless output: every input transaction is surfaced in the
 *     result with `type: 'transfer'`, so downstream pipelines can be sure
 *     the LLM never receives a transfer-shaped transaction
 *
 * Transactions whose `transfer_id` is already set are skipped entirely
 * (already paired upstream). Pattern-detected transfers carry no
 * `suggestedPairId` because they are unpaired candidates — the matching
 * counterpart, if any, lives outside the input batch.
 */
export class TransferDetector {
  /**
   * Runs the full four-phase detection pipeline over `transactions`:
   *
   *   1. Deterministic pair matching (TD-01)
   *   2. Card payment pattern detection (TD-02)
   *   3. Credit reversal pattern detection (TD-03)
   *   4. Lossless fallthrough (TD-04)
   *
   * Lossless contract: every transaction that survives upstream eligibility
   * (i.e. `transfer_id` is null/undefined and `account` is present in
   * `accounts`) appears exactly once in `transfers` with `type: 'transfer'`.
   * Transactions whose `transfer_id` is already set, or whose `account` is
   * not in `accounts`, are intentionally omitted from the result — they were
   * already classified upstream and never reach the LLM (see Phase 16
   * filterer + Plan 19-01 SUMMARY).
   *
   * `pairedTransactionMap` only contains entries for Phase 1 matches;
   * pattern-detected transfers (Phases 2 and 3) and unpaired fallthroughs
   * (Phase 4) carry no `suggestedPairId`.
   */
  detectTransfers(
    transactions: TransactionEntity[],
    accounts: AccountEntity[],
  ): TransferDetectionResult {
    // Input validation: empty input → empty result.
    if (transactions.length === 0 || accounts.length === 0) {
      return {
        transfers: [],
        pairedTransactionMap: new Map(),
      };
    }

    // Account lookup map for O(1) membership checks. Only transactions whose
    // accounts are owned by the user (i.e. present in this map) are eligible
    // for pairing.
    const accountMap = new Map<string, AccountEntity>(
      accounts.map(account => [account.id, account]),
    );

    const transfers: DetectedTransfer[] = [];
    const pairedTransactionMap = new Map<string, string>();
    const alreadyPaired = new Set<string>();

    // Eligible candidates: transactions that are not already paired upstream
    // (per TD-04) and whose account is owned by the user. We preserve input
    // order so first-match-wins is deterministic and reproducible.
    const eligibleTransactions = transactions.filter(
      tx =>
        (tx.transfer_id === null || tx.transfer_id === undefined) &&
        accountMap.has(tx.account),
    );

    // Phase 1 — deterministic pair matching (TD-01).
    for (const tx of eligibleTransactions) {
      if (alreadyPaired.has(tx.id)) {
        // Already consumed as the pair of an earlier transaction; skip — it
        // will have been added to `transfers` when its partner was processed.
        continue;
      }

      const candidate = this.findPairForTransaction(
        tx,
        eligibleTransactions,
        accountMap,
        alreadyPaired,
      );

      if (candidate !== null) {
        transfers.push(this.toDetectedTransfer(tx, candidate.id));
        transfers.push(this.toDetectedTransfer(candidate, tx.id));
        pairedTransactionMap.set(tx.id, candidate.id);
        pairedTransactionMap.set(candidate.id, tx.id);
        alreadyPaired.add(tx.id);
        alreadyPaired.add(candidate.id);
      }
    }

    // Phase 2 — card payment pattern detection (TD-02).
    // Outgoing transactions whose payee/notes match a Brazilian card payment
    // keyword are surfaced as unpaired transfer candidates. They must come
    // after Phase 1 so genuine pairs (which the LLM also must not see) take
    // precedence and gain a `suggestedPairId`.
    for (const tx of eligibleTransactions) {
      if (alreadyPaired.has(tx.id)) {
        continue;
      }
      if (this.isCardPaymentPattern(tx) && this.isOutgoing(tx)) {
        transfers.push(this.toDetectedTransfer(tx));
        alreadyPaired.add(tx.id);
      }
    }

    // Phase 3 — credit reversal pattern detection (TD-03).
    // Incoming transactions on credit-card accounts whose payee/notes match a
    // reversal keyword are surfaced as unpaired transfer candidates. The
    // account-type heuristic plus the incoming-direction check keep false
    // positives in check (T-19-06).
    for (const tx of eligibleTransactions) {
      if (alreadyPaired.has(tx.id)) {
        continue;
      }
      if (
        this.isCreditCardAccount(tx.account, accountMap) &&
        this.isCreditReversalPattern(tx) &&
        this.isIncoming(tx)
      ) {
        transfers.push(this.toDetectedTransfer(tx));
        alreadyPaired.add(tx.id);
      }
    }

    // Phase 4 — lossless fallthrough (TD-04).
    // Every remaining eligible transaction is still emitted as a transfer
    // candidate so the LLM never receives one of these in Phase 20.
    for (const tx of eligibleTransactions) {
      if (alreadyPaired.has(tx.id)) {
        continue;
      }
      transfers.push(this.toDetectedTransfer(tx));
    }

    return { transfers, pairedTransactionMap };
  }

  /**
   * Finds the first eligible pair candidate for `tx` from `eligibleTxs`,
   * skipping any candidate already consumed.
   *
   * A candidate matches when all of the following hold:
   *   - it is not the same transaction
   *   - it is not already paired
   *   - both transactions reference accounts in `accountMap`
   *   - the two accounts are different
   *   - amounts have opposite signs
   *   - amounts have the same absolute value
   *   - dates are within ±3 days of each other
   */
  private findPairForTransaction(
    tx: TransactionEntity,
    eligibleTxs: TransactionEntity[],
    accountMap: Map<string, AccountEntity>,
    alreadyPaired: Set<string>,
  ): TransactionEntity | null {
    for (const candidate of eligibleTxs) {
      if (candidate.id === tx.id) {
        continue;
      }
      if (alreadyPaired.has(candidate.id)) {
        continue;
      }
      if (!accountMap.has(candidate.account)) {
        continue;
      }
      if (candidate.account === tx.account) {
        continue;
      }
      if (!this.isOppositeDirection(tx.amount, candidate.amount)) {
        continue;
      }
      if (Math.abs(tx.amount) !== Math.abs(candidate.amount)) {
        continue;
      }
      if (!this.isWithinDateRange(tx.date, candidate.date)) {
        continue;
      }
      return candidate;
    }
    return null;
  }

  /**
   * Returns true when the two amounts have opposite signs (one strictly
   * positive, one strictly negative). Zero amounts never qualify as transfers.
   */
  private isOppositeDirection(amount1: number, amount2: number): boolean {
    return (amount1 > 0 && amount2 < 0) || (amount1 < 0 && amount2 > 0);
  }

  /**
   * Returns true when `date1` and `date2` (ISO date strings) are within
   * `days` calendar days of each other, inclusive. Same-day transfers (delta
   * = 0) are valid matches.
   *
   * Returns false when either date fails to parse — guard against
   * malformed input from upstream callers (T-19-02).
   */
  private isWithinDateRange(
    date1: string,
    date2: string,
    days: number = DEFAULT_DATE_WINDOW_DAYS,
  ): boolean {
    const d1 = new Date(date1).getTime();
    const d2 = new Date(date2).getTime();
    if (Number.isNaN(d1) || Number.isNaN(d2)) {
      return false;
    }
    const diffDays = Math.abs(d1 - d2) / MS_PER_DAY;
    return diffDays <= days;
  }

  /**
   * Returns true when any of the transaction's payee/notes fields contain a
   * Brazilian card payment keyword (TD-02). Matching is case-insensitive and
   * substring-based, so phrases such as "PGTO CARTAO XYZ 12/24" still match.
   */
  private isCardPaymentPattern(tx: TransactionEntity): boolean {
    const haystack = this.transactionText(tx);
    if (haystack === '') {
      return false;
    }
    return CARD_PAYMENT_PATTERNS.some(pattern => haystack.includes(pattern));
  }

  /**
   * Returns true when the transaction is outgoing (negative amount). Card
   * payments are always money leaving the account; positive matches on a card
   * payment keyword are treated as a different shape (e.g. a card-payment
   * reversal would surface elsewhere).
   */
  private isOutgoing(tx: TransactionEntity): boolean {
    return tx.amount < 0;
  }

  /**
   * Returns true when the transaction is incoming (positive amount). Credit
   * reversals are always money entering the credit-card account.
   */
  private isIncoming(tx: TransactionEntity): boolean {
    return tx.amount > 0;
  }

  /**
   * Returns true when any of the transaction's payee/notes fields contain a
   * Brazilian credit reversal keyword (TD-03). Caller must additionally
   * confirm the transaction is incoming on a credit-card account before
   * treating the match as a reversal.
   */
  private isCreditReversalPattern(tx: TransactionEntity): boolean {
    const haystack = this.transactionText(tx);
    if (haystack === '') {
      return false;
    }
    return CREDIT_REVERSAL_PATTERNS.some(pattern => haystack.includes(pattern));
  }

  /**
   * Returns true when the account referenced by `accountId` looks like a
   * credit-card account based on its name. Heuristic only — names containing
   * "credit" or "cartao" (case-insensitive) qualify. Mitigated against false
   * positives (T-19-06) by requiring callers to pair this with a reversal
   * keyword and an incoming amount.
   *
   * Returns false when the account is not present in the map (off-budget or
   * unknown accounts cannot host reversals from the user's perspective).
   */
  private isCreditCardAccount(
    accountId: string,
    accountMap: Map<string, AccountEntity>,
  ): boolean {
    const account = accountMap.get(accountId);
    if (!account) {
      return false;
    }
    const name = account.name.toUpperCase();
    return CREDIT_CARD_ACCOUNT_NAME_MARKERS.some(marker =>
      name.includes(marker),
    );
  }

  /**
   * Concatenates the transaction's text-bearing fields (payee, imported
   * payee, notes) into a single upper-cased haystack for substring keyword
   * matching. Null/undefined values are treated as empty strings so missing
   * fields never throw.
   */
  private transactionText(tx: TransactionEntity): string {
    return [tx.payee ?? '', tx.imported_payee ?? '', tx.notes ?? '']
      .join(' ')
      .toUpperCase();
  }

  /**
   * Wraps a TransactionEntity as a DetectedTransfer, stripping the
   * `category` field (transfers are not categorized) and tagging with
   * `type: 'transfer'`.
   */
  private toDetectedTransfer(
    tx: TransactionEntity,
    suggestedPairId?: string,
  ): DetectedTransfer {
    const { category: _category, ...rest } = tx;
    const detected: DetectedTransfer = {
      ...rest,
      type: 'transfer',
    };
    if (suggestedPairId !== undefined) {
      detected.suggestedPairId = suggestedPairId;
    }
    return detected;
  }
}
