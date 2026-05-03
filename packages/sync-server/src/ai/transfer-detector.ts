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
 * TransferDetector — deterministic transfer pair matcher.
 *
 * Implements TD-01 (deterministic transfer pair detection): given a list of
 * transactions and the user's accounts, identifies likely transfer pairs by
 * matching on:
 *
 *   - same absolute amount (cents-precision)
 *   - dates within ±3 days of each other
 *   - opposite directions (one outgoing, one incoming)
 *   - different accounts (both must be in the supplied account map)
 *
 * The first eligible candidate (by input array order) is selected as the pair —
 * no scoring, no probabilistic matching, no LLM involvement.
 *
 * Transactions whose `transfer_id` is already set are skipped entirely (per
 * TD-04, already-paired transfers are never re-paired and the LLM never sees
 * them).
 */
export class TransferDetector {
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
      } else {
        // Lossless: unpaired transactions are still surfaced as transfer
        // candidates so the LLM never sees them (TD-04).
        transfers.push(this.toDetectedTransfer(tx));
      }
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
