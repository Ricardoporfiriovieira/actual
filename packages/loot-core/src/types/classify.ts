import type { CategoryGroupEntity } from './models/category-group';
import type { PayeeEntity } from './models/payee';
import type { RuleEntity } from './models/rule';
import type { TransactionEntity } from './models/transaction';

export type ClassifyResult =
  | {
      transactionId: string;
      type: 'existing';
      categoryId: string;
      categoryName: string;
    }
  | {
      transactionId: string;
      type: 'new';
      suggestedCategoryName: string;
    };

export type ClassifyResponse = {
  results: ClassifyResult[];
  failed: { transactionId: string; reason: string }[];
};

export type ClassifyPayload = {
  transactions: TransactionEntity[];
  categoryGroups: CategoryGroupEntity[];
  payees: PayeeEntity[];
  rules: RuleEntity[];
};
