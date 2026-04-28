export type CategorizeTransactionAction = {
  type: 'categorize_transaction';
  transactionId: string;
  categoryId: string;
};

export type CreateRuleAction = {
  type: 'create_rule';
  rule: {
    stage: null;
    conditionsOp: 'and';
    conditions: Array<{
      field: 'payee';
      op: 'is';
      value: string; // payee UUID
    }>;
    actions: Array<{
      field: 'category';
      op: 'set';
      value: string; // category UUID
    }>;
  };
};

export type PendingAction = CategorizeTransactionAction | CreateRuleAction;

export type AgentQueryResult = {
  response: string;
  pendingActions: PendingAction[];
};
