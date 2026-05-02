import type { CategoryEntity } from '@actual-app/core/types/models/category';
import type { CategoryGroupEntity } from '@actual-app/core/types/models/category-group';
import type { PayeeEntity } from '@actual-app/core/types/models/payee';
import type {
  RuleEntity,
  SetRuleActionEntity,
} from '@actual-app/core/types/models/rule';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';

type RuleDescription = {
  ruleName: string;
  categoryName: string;
  categoryId: string;
  conditions: { field: string; op: string; value: string | string[] }[];
};

function transformRulesToDescriptions(
  rules: RuleEntity[],
  categoryGroups: CategoryGroupEntity[],
  payees: PayeeEntity[],
): RuleDescription[] {
  // Flatten all categories from all groups for lookup
  const allCategories: CategoryEntity[] = categoryGroups.flatMap(
    g => g.categories ?? [],
  );

  return rules
    .map(rule => {
      // Find the category-set action
      const categoryAction = rule.actions.find(
        (action): action is SetRuleActionEntity =>
          'field' in action &&
          action.field === 'category' &&
          action.op === 'set',
      );
      const categoryId = categoryAction?.value as string | undefined;
      if (!categoryId) return null;

      const category = allCategories.find(c => c.id === categoryId);
      const categoryName = category?.name ?? 'unknown';

      const resolvePayeeValue = (value: unknown): string | string[] => {
        if (Array.isArray(value)) {
          return value.map(
            (id: string) => payees.find(p => p.id === id)?.name ?? id,
          );
        }
        const str = String(value);
        return payees.find(p => p.id === str)?.name ?? str;
      };

      const conditions = rule.conditions.map(c => {
        const value =
          c.field === 'payee' && c.type === 'id'
            ? resolvePayeeValue(c.value)
            : typeof c.value === 'object' && c.value !== null
              ? (c.value as string[])
              : String(c.value);
        return { field: c.field, op: c.op, value };
      });

      return {
        ruleName: 'Unnamed rule',
        categoryName,
        categoryId,
        conditions,
      };
    })
    .filter(r => r !== null);
}

function renderConditionValue(value: string | string[]): string {
  return Array.isArray(value) ? value.join(', ') : value;
}

export function generateClassifyPrompt(
  categoryGroups: CategoryGroupEntity[],
  transaction: TransactionEntity,
  payees: PayeeEntity[],
  rules: RuleEntity[],
): string {
  const amount = Math.abs(transaction.amount);
  const type = transaction.amount > 0 ? 'Income' : 'Outcome';
  const description = transaction.notes ?? '';
  const payeeName = payees.find(p => p.id === transaction.payee)?.name ?? '';
  const importedPayee = transaction.imported_payee ?? '';
  const date = transaction.date ?? '';

  const rulesDescription = transformRulesToDescriptions(
    rules,
    categoryGroups,
    payees,
  );

  const lines: string[] = [];

  lines.push('I want to categorize the given bank transaction.');
  lines.push('');
  lines.push('Transaction details:');
  lines.push(`* Amount: ${amount}`);
  lines.push(`* Type: ${type}`);
  if (description) {
    lines.push(`* Description: ${description}`);
  }
  if (payeeName) {
    lines.push(`* Payee: ${payeeName}`);
  } else {
    lines.push(`* Payee: ${importedPayee}`);
  }
  if (date) {
    lines.push(`* Date: ${date}`);
  }
  lines.push('');
  lines.push('Existing categories by group:');
  for (const group of categoryGroups) {
    lines.push(`GROUP: ${group.name} (ID: "${group.id}")`);
    for (const cat of group.categories ?? []) {
      lines.push(`* ${cat.name} (ID: "${cat.id}")`);
    }
  }
  lines.push('');

  if (rulesDescription.length > 0) {
    lines.push('Existing Rules:');
    rulesDescription.forEach((rule, index) => {
      const condStr = rule.conditions
        .map(c => `${c.field} ${c.op} ${renderConditionValue(c.value)}`)
        .join(', ');
      lines.push(`${index + 1}. ${rule.ruleName} → ${rule.categoryName}`);
      lines.push(`   Conditions: ${condStr}`);
    });
    lines.push('');
  }

  lines.push(
    'IMPORTANT: You MUST respond with ONLY a valid JSON object using this structure:',
  );
  lines.push('{');
  lines.push('  "type": "existing"|"new"|"rule",');
  lines.push(
    '  "categoryId": "string", // Required for existing category or rule match',
  );
  lines.push('  "ruleName": "string", // Required if matching rule');
  lines.push('  "newCategory": { // Required if suggesting new category');
  lines.push('    "name": "string", ');
  lines.push('    "groupName": "string",');
  lines.push('    "groupIsNew": boolean');
  lines.push('  }');
  lines.push('}');
  lines.push('');
  lines.push(
    'DO NOT output any text before or after the JSON. Your entire response must be a valid, parsable JSON object.',
  );
  lines.push('');
  lines.push('Examples:');
  lines.push('{"type": "existing", "categoryId": "abc123"}');
  lines.push(
    '{"type": "rule", "categoryId": "def456", "ruleName": "Coffee Shop"}',
  );
  lines.push(
    '{"type": "new", "newCategory": {"name": "Pet Supplies", "groupName": "Pets", "groupIsNew": true}}',
  );

  return lines.join('\n');
}
