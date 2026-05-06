import type { AgentQueryResult } from '@actual-app/core/types/ai-actions';
import {
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

import { ActionCollector } from './action-collector.js';
import { systemPrompt } from './prompts.js';
import {
  DEFAULT_CLAUDE_MODEL,
  DEFAULT_GEMINI_MODEL,
  getModelWithFallback,
} from './providers.js';
import type { ActiveProvider } from './providers.js';
import {
  classify_transaction,
  create_rule,
  get_budget_summary,
  get_transactions,
  get_uncategorized_transactions,
  list_accounts,
  list_rules,
  suggest_rules_for_uncategorized,
  update_rule,
} from './tools/index.js';
import type { ToolContext } from './tools/index.js';

export const createAgent = (
  context: ToolContext,
  googleApiKey: string,
  anthropicApiKey: string,
  activeProvider: ActiveProvider = 'auto',
  geminiModel = DEFAULT_GEMINI_MODEL,
  claudeModel = DEFAULT_CLAUDE_MODEL,
) => {
  const model = getModelWithFallback(
    googleApiKey || undefined,
    anthropicApiKey || undefined,
    activeProvider,
    geminiModel,
    claudeModel,
  );

  const tools = [
    new DynamicStructuredTool({
      name: 'get_budget_summary',
      description: 'Get a high-level summary of the budget.',
      schema: z.object({ month: z.string().optional() }),
      func: input => get_budget_summary(context, input),
    }),
    new DynamicStructuredTool({
      name: 'list_accounts',
      description: 'List all accounts.',
      schema: z.object({}),
      func: () => list_accounts(context),
    }),
    new DynamicStructuredTool({
      name: 'get_transactions',
      description: 'Retrieve transactions.',
      schema: z.object({
        accountId: z.string().optional(),
        startDate: z.string().optional(),
        endDate: z.string().optional(),
        limit: z.number().optional(),
      }),
      func: input => get_transactions(context, input),
    }),
    new DynamicStructuredTool({
      name: 'get_uncategorized_transactions',
      description:
        'Returns the count and IDs of all uncategorized transactions, plus a 10-item sample with date/amount/payee. Use `count` to answer "how many" questions and `transactionIds` when classifying transactions.',
      schema: z.object({}),
      func: () => get_uncategorized_transactions(context),
    }),
    new DynamicStructuredTool({
      name: 'classify_transaction',
      description: 'Suggest a category for a specific transaction.',
      schema: z.object({
        transactionId: z.string(),
        suggestedCategoryId: z.string(),
      }),
      func: input =>
        classify_transaction(context, {
          transactionId: input.transactionId,
          suggestedCategoryId: input.suggestedCategoryId,
        }),
    }),
    new DynamicStructuredTool({
      name: 'list_rules',
      description:
        'Lists all existing rules with human-readable conditions and actions. Use before creating a new rule to check for duplicates. Returns each rule with id, stage, conditionsSummary, and actionsSummary.',
      schema: z.object({}),
      func: () => list_rules(context),
    }),
    new DynamicStructuredTool({
      name: 'suggest_rules_for_uncategorized',
      description:
        'Groups uncategorized transactions by payee and suggests a categorization rule for each group. Returns up to 10 suggestions with payeeName, suggestedCategoryName, transactionCount, and sampleTransactions.',
      schema: z.object({}),
      func: () => suggest_rules_for_uncategorized(context),
    }),
  ];

  return {
    async processQuery(input: string): Promise<AgentQueryResult> {
      const collector = new ActionCollector();

      const collectorTools = [
        new DynamicStructuredTool({
          name: 'create_rule',
          description:
            'Queue a new categorization or rename rule for user confirmation. ALWAYS call list_rules first to check for duplicates. Explain the proposed rule in plain language before calling this tool. The rule is not applied until the user confirms in the confirmation strip.',
          schema: z.object({
            stage: z
              .enum(['pre', 'post'])
              .nullable()
              .describe(
                'null = categorization rule (runs at import); "pre" = payee rename (runs before categorization)',
              ),
            conditionsOp: z.enum(['and', 'or']),
            conditions: z.array(
              z.object({
                field: z
                  .string()
                  .describe('e.g. "payee", "imported_payee", "notes"'),
                op: z.string().describe('e.g. "is", "contains", "matches"'),
                value: z.unknown(),
              }),
            ),
            actions: z.array(
              z.object({
                op: z.string().describe('e.g. "set"'),
                field: z
                  .string()
                  .optional()
                  .describe('e.g. "category", "payee_name"'),
                value: z.unknown().optional(),
              }),
            ),
          }),
          func: input =>
            create_rule(
              context,
              collector,
              input as Parameters<typeof create_rule>[2],
            ),
        }),
        new DynamicStructuredTool({
          name: 'update_rule',
          description:
            "Queue an update to an existing rule's actions for user confirmation. Use list_rules to get the ruleId. Only actions can be updated (stage and conditions are read-only). The update is not applied until the user confirms.",
          schema: z.object({
            ruleId: z
              .string()
              .describe(
                'The id of the rule to update. Get it from list_rules.',
              ),
            actions: z.array(
              z.object({
                op: z.string(),
                field: z.string().optional(),
                value: z.unknown().optional(),
              }),
            ),
          }),
          func: input =>
            update_rule(
              context,
              collector,
              input as Parameters<typeof update_rule>[2],
            ),
        }),
      ];

      const allTools = [...tools, ...collectorTools];
      const modelWithTools = model.bind({ tools: allTools });

      const messages: BaseMessage[] = [
        new SystemMessage(systemPrompt),
        new HumanMessage(input),
      ];

      const MAX_ITERATIONS = 5;
      for (let i = 0; i < MAX_ITERATIONS; i++) {
        const response = await modelWithTools.invoke(messages);
        messages.push(response);

        if (response.tool_calls && response.tool_calls.length > 0) {
          for (const toolCall of response.tool_calls) {
            const tool = allTools.find(t => t.name === toolCall.name);
            if (tool) {
              try {
                const result = await (
                  tool.invoke as (input: unknown) => Promise<unknown>
                )(toolCall.args);
                messages.push(
                  new ToolMessage({
                    tool_call_id: toolCall.id || `call_${Math.random()}`,
                    content:
                      typeof result === 'string'
                        ? result
                        : JSON.stringify(result),
                    name: toolCall.name,
                  }),
                );
              } catch (err: unknown) {
                messages.push(
                  new ToolMessage({
                    tool_call_id: toolCall.id || `call_${Math.random()}`,
                    content: `Error: ${err instanceof Error ? err.message : String(err)}`,
                    name: toolCall.name,
                  }),
                );
              }
            } else {
              messages.push(
                new ToolMessage({
                  tool_call_id: toolCall.id || `call_${Math.random()}`,
                  content: `Error: Unknown tool '${toolCall.name}'.`,
                  name: toolCall.name,
                }),
              );
            }
          }
          continue;
        }

        return {
          response:
            typeof response.content === 'string'
              ? response.content
              : JSON.stringify(response.content),
          pendingActions: collector.getAll(),
        };
      }
      return {
        response: "I'm sorry, I needed too many steps.",
        pendingActions: collector.getAll(),
      };
    },
  };
};
