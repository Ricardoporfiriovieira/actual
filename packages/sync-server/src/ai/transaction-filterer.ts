import type { TransactionEntity } from '@actual-app/core/types/models/transaction';

const ACTUAL_AI_MISS_TAG = '#actual-ai-miss';

export class TransactionFilterer {
  filter(transactions: TransactionEntity[]): TransactionEntity[] {
    return transactions.filter(tx => this.isEligible(tx));
  }

  private isEligible(tx: TransactionEntity): boolean {
    // FILT-01: exclude transfers
    if (tx.transfer_id !== null && tx.transfer_id !== undefined) {
      return false;
    }

    // FILT-01: exclude starting balance entries
    if (tx.starting_balance_flag === true) {
      return false;
    }

    // FILT-01: exclude transactions with no payee info
    const hasPayee =
      (tx.imported_payee !== null &&
        tx.imported_payee !== undefined &&
        tx.imported_payee !== '') ||
      (tx.payee !== null && tx.payee !== undefined && tx.payee !== '');
    if (!hasPayee) {
      return false;
    }

    // FILT-01: exclude parent split transactions
    if (tx.is_parent === true) {
      return false;
    }

    // FILT-02: exclude transactions previously missed by AI
    if ((tx.notes ?? '').includes(ACTUAL_AI_MISS_TAG)) {
      return false;
    }

    return true;
  }
}
