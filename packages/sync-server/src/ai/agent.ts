import {
  HumanMessage,
  SystemMessage,
  ToolMessage,
} from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { z } from 'zod';

import type { AgentQueryResult } from '@actual-app/core/types/ai-actions';

import { ActionCollector } from './action-collector.js';
import { systemPrompt } from './prompts.js';
import {
  type ActiveProvider,
  DEFAULT_CLAUDE_MODEL,
  DEFAULT_GEMINI_MODEL,
  getModelWithFallback,
} from './providers.js';
import {
  classify_transaction,
  get_budget_summary,
  get_transactions,
  get_uncategorized_transactions,
  list_accounts,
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
  ];

  const modelWithTools = model.bind({ tools });

  return {
    async processQuery(input: string): Promise<AgentQueryResult> {
      const collector = new ActionCollector();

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
            const tool = tools.find(t => t.name === toolCall.name);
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
