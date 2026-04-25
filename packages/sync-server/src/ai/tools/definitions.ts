import { z } from 'zod';

/**
 * Zod schema for get_budget_summary tool input.
 * Provides a high-level overview of the budget for a specific month.
 */
export const GetBudgetSummarySchema = z
  .object({
    month: z
      .string()
      .regex(/^\d{4}-\d{2}$/)
      .describe(
        'The month to get the summary for in YYYY-MM format. Defaults to current month if not provided.',
      )
      .optional(),
  })
  .describe(
    'Get a high-level summary of the budget for a specific month, including total income, expenses, and balance.',
  );

/**
 * Zod schema for list_accounts tool input.
 * Lists all accounts available in the budget.
 */
export const ListAccountsSchema = z
  .object({
    type: z
      .enum([
        'checking',
        'savings',
        'credit',
        'investment',
        'mortgage',
        'other',
      ])
      .describe('Optional filter for account type.')
      .optional(),
  })
  .describe('List all accounts in the budget, optionally filtered by type.');

/**
 * Zod schema for get_transactions tool input.
 * Retrieves a list of transactions based on various filters.
 */
export const GetTransactionsSchema = z
  .object({
    accountId: z
      .string()
      .describe('Filter transactions by account ID.')
      .optional(),
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .describe('Filter transactions starting from this date (YYYY-MM-DD).')
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .describe('Filter transactions until this date (YYYY-MM-DD).')
      .optional(),
    limit: z
      .number()
      .int()
      .positive()
      .default(50)
      .describe('Maximum number of transactions to return. Defaults to 50.')
      .optional(),
  })
  .describe(
    'Retrieve a list of transactions with optional filtering by account, date range, and limit.',
  );

/**
 * Zod schema for classify_transaction tool input.
 * Suggests a category for a specific transaction.
 */
export const ClassifyTransactionSchema = z
  .object({
    transactionId: z
      .string()
      .describe('The ID of the transaction to classify.'),
    suggestedCategoryId: z
      .string()
      .describe('The suggested category ID for the transaction.'),
  })
  .describe('Apply a suggested category to a specific transaction.');
