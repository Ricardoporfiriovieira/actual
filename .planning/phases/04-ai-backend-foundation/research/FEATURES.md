# AI Backend Foundation: Feature Definition Guide

This document defines the semantic tools and JSON output patterns for the Actual Budget AI Agent.

## Semantic Tool Definitions

Tools are the primary way the agent interacts with the Actual Budget ecosystem. They must be defined with business logic in mind, not just as API wrappers.

### Best Practices

- **Use Zod for Schemas:** Every tool must have a `schema` property defined with a Zod object.
- **Describe Everything:** Use `.describe()` on every Zod field to explain the business context to the LLM.
- **Atomic Operations:** Prefer small, atomic tools that can be composed over large "all-in-one" tools.

### Example: `classify_transactions`

Instead of a raw `updateTransactions` tool, provide a semantic one:

```typescript
import { tool } from '@langchain/core/tools';
import { z } from 'zod';

export const classifyTransactionsTool = tool(
  async ({ transactionIds, categoryId }) => {
    // Call loot-core: batchUpdateTransactions({ updated: transactionIds.map(id => ({ id, category: categoryId })) })
    return { success: true, count: transactionIds.length };
  },
  {
    name: 'classify_transactions',
    description:
      'Assigns a specific category to one or more transactions. Use this for bulk organization.',
    schema: z.object({
      transactionIds: z
        .array(z.string())
        .describe('List of transaction UUIDs to update'),
      categoryId: z.string().describe('The UUID of the target category'),
    }),
  },
);
```

## JSON Output Generation

The agent must return structured JSON that matches Actual Budget's internal models.

### Primary Entities

- **`CustomReportEntity`:** Used when the agent creates or suggests a report.
- **`DataEntity`:** Used when the agent presents summarized financial data.

### Implementation with `withStructuredOutput`

Use this pattern to ensure the model's response is deterministic:

```typescript
import { z } from 'zod';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

const ReportSchema = z.object({
  name: z.string().describe('Title of the report'),
  startDate: z.string().describe('YYYY-MM-DD'),
  endDate: z.string().describe('YYYY-MM-DD'),
  graphType: z.enum(['BarGraph', 'LineGraph', 'DonutGraph', 'TableGraph']),
  conditions: z
    .array(z.any())
    .optional()
    .describe('Filters to apply to the data'),
});

const model = new ChatGoogleGenerativeAI({ model: 'gemini-1.5-flash' });
const structuredAgent = model.withStructuredOutput(ReportSchema);
```

## Security & Validation Checklist

1. **Tool Access Control:** Check if the user has opted-in to AI features before initializing tools.
2. **Key Encryption:** Ensure the `user-token` used for API calls is handled securely in the backend.
3. **Execution Levels:**
   - **L1 Suggestions:** Only generate JSON, do not call state-changing tools.
   - **L2 Quick Confirm:** Call tools that modify metadata (e.g., renaming).
   - **L3 Strict Confirm:** Mandatory preview for data modifications (e.g., transaction creation/deletion).
4. **Input Sanitization:** Validate all string inputs for SQL injection or prompt injection patterns using Zod refinements.
