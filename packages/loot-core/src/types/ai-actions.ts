import type {
  NewRuleEntity,
  RuleActionEntity,
} from '@actual-app/core/types/models/rule';

export type CategorizeTransactionAction = {
  type: 'categorize_transaction';
  transactionId: string;
  categoryId: string;
};

// D-04: Use NewRuleEntity directly — avoids drift if rule model evolves
export type CreateRuleAction = {
  type: 'create_rule';
  rule: NewRuleEntity;
};

// D-05: actions-only update — stage/conditions changes are out of scope (Phase 23 RULE-04 intent)
export type UpdateRuleAction = {
  type: 'update_rule';
  ruleId: string;
  actions: RuleActionEntity[];
};

// D-06: Widened union includes all three variants
export type PendingAction =
  | CategorizeTransactionAction
  | CreateRuleAction
  | UpdateRuleAction;

export type AgentQueryResult = {
  response: string;
  pendingActions: PendingAction[];
};
