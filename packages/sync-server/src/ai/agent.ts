import {
  ChatPromptTemplate,
  MessagesPlaceholder,
} from '@langchain/core/prompts';
import { DynamicStructuredTool } from '@langchain/core/tools';
import { AgentExecutor, createToolCallingAgent } from 'langchain/agents';
import { z } from 'zod';

import { getModelWithFallback } from './providers.js';
import {
  classify_transaction,
  get_budget_summary,
  get_transactions,
  list_accounts,
  type ToolContext,
} from './tools/index.js';

export const createAgent = (
  context: ToolContext,
  googleApiKey: string,
  anthropicApiKey: string,
) => {
  const model = getModelWithFallback(googleApiKey, anthropicApiKey);

  const tools = [
    new DynamicStructuredTool({
      name: 'get_budget_summary',
      description:
        'Get a high-level summary of the budget for a specific month.',
      schema: z.object({
        month: z.string().optional().describe('YYYY-MM format'),
      }),
      func: input => get_budget_summary(context, input),
    }),
    new DynamicStructuredTool({
      name: 'list_accounts',
      description: 'List all accounts in the budget.',
      schema: z.object({ type: z.string().optional() }),
      func: input => list_accounts(context, input),
    }),
    new DynamicStructuredTool({
      name: 'get_transactions',
      description: 'Retrieve a list of transactions with optional filtering.',
      schema: z.object({
        accountId: z.string().optional(),
        endDate: z.string().optional(),
        limit: z.number().optional(),
        startDate: z.string().optional(),
      }),
      func: input => get_transactions(context, input),
    }),
    new DynamicStructuredTool({
      name: 'classify_transaction',
      description: 'Apply a suggested category to a specific transaction.',
      schema: z.object({
        suggestedCategoryId: z.string(),
        transactionId: z.string(),
      }),
      func: input => classify_transaction(context, input),
    }),
  ];

  const prompt = ChatPromptTemplate.fromMessages([
    [
      'system',
      'You are a helpful AI assistant for Actual Budget. You must respond in valid JSON where required. If you make a tool call error, self-correct by re-evaluating the requirements.',
    ],
    ['human', '{input}'],
    new MessagesPlaceholder('agent_scratchpad'),
  ]);

  const agent = createToolCallingAgent({
    llm: model,
    prompt,
    tools,
  });

  const executor = new AgentExecutor({
    agent,
    maxIterations: 5,
    returnIntermediateSteps: true,
    tools,
  });

  return {
    async processQuery(input: string) {
      let retryCount = 0;
      const MAX_RETRIES = 1;

      while (retryCount <= MAX_RETRIES) {
        try {
          return await executor.invoke({ input });
        } catch (error: unknown) {
          if (retryCount >= MAX_RETRIES) throw error;
          retryCount++;
          console.warn(
            'Agent tool call error, retrying...',
            (error as Error).message,
          );
          // Append the error to the prompt if possible or just retry
        }
      }
      throw new Error('Max retries exceeded');
    },
  };
};
