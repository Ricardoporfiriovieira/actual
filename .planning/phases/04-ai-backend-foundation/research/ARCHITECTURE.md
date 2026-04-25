# Phase 4: AI Backend Foundation - Research & Architecture

**Researched:** 2026-04-25
**Domain:** AI Backend Architecture / LangChain Orchestration
**Confidence:** HIGH

## Summary

This research establishes the foundational architecture for the AI Agent integrated into Actual Budget's backend. The primary challenge identified is the global state management in `loot-core`, which necessitates an isolation strategy using Node.js Worker Threads. The Agent logic will be integrated directly into `sync-server`, leveraging its existing session management and access to user budget files. A dedicated Tool Layer will bridge the Agent to `loot-core` handlers, providing a secure, semantic interface for the LLM.

**Primary recommendation:** Integrate the AI Agent as a new module in `sync-server` that spawns isolated Worker Threads for each budget interaction, ensuring data privacy and preventing global state contamination.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Provider:** Support Google Gemini and Anthropic Claude with fallback strategies.
- **Framework:** Use LangChain for orchestration, tool calling, and multi-step reasoning.
- **Location:** Backend service integrated with `sync-server`.
- **Tool Layer:** Agent -> Tool Layer -> `loot-core` APIs.
- **Output:** Agent returns structured JSON only (Actual Budget report schema).
- **Key Storage:** Stored in backend, encrypted at rest (AES).
- **Execution Model:** 3-Level Model (Suggestions, Quick Confirm, Strict Confirm).

### the agent's Discretion

- Specific module organization within `sync-server`.
- Tool definition granularity.
- Choice of encryption library (prefer standard Node `crypto`).

### Deferred Ideas (OUT OF SCOPE)

- Frontend UI components (Sidebar, Search bar).
- Advanced insight generation.
  </user_constraints>

<phase_requirements>

## Phase Requirements

| ID    | Description               | Research Support                                        |
| ----- | ------------------------- | ------------------------------------------------------- |
| AI-01 | Secure Agent Architecture | Identified Worker Threads for isolation.                |
| AI-02 | LangChain Orchestration   | Standard stack identified (LangChain core + providers). |
| AI-03 | Tool Layer Implementation | Mapping Agent tools to `loot-core` handlers.            |
| AI-04 | Secure Key Management     | Leveraging `account.sqlite` for encrypted storage.      |

</phase_requirements>

## Architectural Responsibility Map

| Capability         | Primary Tier  | Secondary Tier | Rationale                                            |
| ------------------ | ------------- | -------------- | ---------------------------------------------------- |
| AI Orchestration   | API / Backend | —              | Centralized control of LLM calls and tool execution. |
| Tool Definition    | API / Backend | —              | Semantic bridge between LLM and business logic.      |
| Budget Interaction | API / Backend | Database       | Uses `loot-core` to read/write user data.            |
| Key Management     | API / Backend | —              | Securely stores and retrieves API keys and secrets.  |
| User Isolation     | API / Backend | —              | Ensures one user's data doesn't leak to another.     |

## Standard Stack

### Core

| Library                 | Version | Purpose             | Why Standard                                               |
| ----------------------- | ------- | ------------------- | ---------------------------------------------------------- |
| langchain               | ^0.1.x  | Agent orchestration | Industry standard for LLM apps. [VERIFIED: npm registry]   |
| @langchain/google-genai | ^0.0.x  | Gemini integration  | Official integration. [VERIFIED: npm registry]             |
| @langchain/anthropic    | ^0.1.x  | Claude integration  | Official integration. [VERIFIED: npm registry]             |
| zod                     | ^3.x    | Tool validation     | First-class support in LangChain. [VERIFIED: npm registry] |

### Supporting

| Library          | Version      | Purpose        | When to Use                                               |
| ---------------- | ------------ | -------------- | --------------------------------------------------------- |
| worker_threads   | (Built-in)   | Isolation      | For running `loot-core` per-budget. [VERIFIED: Node docs] |
| crypto           | (Built-in)   | Encryption     | AES-256-GCM for API keys. [VERIFIED: Node docs]           |
| @actual-app/core | workspace:\* | Business logic | Primary data interface. [VERIFIED: Codebase]              |

**Installation:**

```bash
yarn workspace @actual-app/sync-server add langchain @langchain/google-genai @langchain/anthropic zod
```

## Architecture Patterns

### System Architecture Diagram

Data flow:

1. `Client` -> `POST /ai/query` -> `sync-server` (Main Thread)
2. `Main Thread`: Validate session, load encrypted keys from `account.sqlite`.
3. `Main Thread`: Spawn `Worker Thread`, pass budget info and keys.
4. `Worker Thread`: Initialize `loot-core`, load budget.
5. `Worker Thread`: Run `LangChain Agent` with Gemini/Claude.
6. `Agent`: Call `Tools` (Tool Layer).
7. `Tools`: Execute `loot-core` handlers (e.g., `get-transactions`).
8. `Worker Thread`: Return JSON response to `Main Thread`.
9. `Main Thread`: Return response to `Client`.

### Recommended Project Structure

```
packages/sync-server/src/ai/
├── app-ai.ts         # Express router and entry point
├── agent.ts          # LangChain agent definition
├── tools.ts          # Tool Layer (LangChain tools)
├── worker.ts         # Worker Thread entry point
├── security.ts       # Encryption/decryption helpers
└── types.ts          # AI-specific types
```

### Pattern 1: Isolated Tool Execution

**What:** Running the LLM agent and `loot-core` in a separate Node.js Worker Thread.
**When to use:** Every AI request that interacts with budget data.
**Example:**

```typescript
// packages/sync-server/src/ai/worker.ts
import { parentPort, workerData } from 'worker_threads';
import { init as initLootCore } from '@actual-app/api';

async function execute() {
  const { budgetId, query, decryptionKey } = workerData;
  const loot = await initLootCore({ dataDir: './user-files' });
  await loot.send('load-budget', { id: budgetId, key: decryptionKey });

  // Initialize Agent with tools that use 'loot.send'
  // ...
  parentPort.postMessage(result);
}
```

## Don't Hand-Roll

| Problem           | Don't Build             | Use Instead          | Why                                                        |
| ----------------- | ----------------------- | -------------------- | ---------------------------------------------------------- |
| LLM Orchestration | Custom fetch/retry      | LangChain            | Handles tool calling, retries, and history.                |
| Tool Schema       | Manual JSON validation  | Zod + StructuredTool | Automatic schema generation for LLM.                       |
| Multi-tenancy     | Custom global reset     | Worker Threads       | `loot-core` has global state; workers provide clean slate. |
| Crypto            | Custom XOR/Substitution | `crypto` (AES-GCM)   | Security standard.                                         |

## Environment Availability

| Dependency       | Required By     | Available | Version      | Fallback         |
| ---------------- | --------------- | --------- | ------------ | ---------------- |
| Node.js          | Runtime         | ✓         | 22.22.0      | —                |
| Yarn             | Package Manager | ✓         | 4.13.0       | —                |
| better-sqlite3   | Database        | ✓         | 12.8.0       | —                |
| @actual-app/core | Business Logic  | ✓         | workspace:\* | —                |
| LangChain        | Orchestration   | ✗         | —            | Install via yarn |

## Common Pitfalls

### Pitfall 1: Loot-core Global State Contamination

**What goes wrong:** Loading multiple budgets in the same process causes one user's data to overwrite another's in internal caches.
**How to avoid:** Use `Worker Threads` or separate processes for each budget load.

### Pitfall 2: Prompt Injection via AQL

**What goes wrong:** The LLM might generate malicious AQL queries if the `query_aql` tool is too open.
**How to avoid:** Use specific semantic tools (e.g., `get_spending_by_category`) instead of raw AQL where possible. If AQL is needed, strictly scope it to the current user's database.

### Pitfall 3: Decryption Key Management

**What goes wrong:** Storing user E2EE keys in plain text on the server.
**How to avoid:** Use a Master Key (env var) to encrypt user-provided budget keys before storing in `account.sqlite`.

## Code Examples

### Tool Definition Example

```typescript
import { z } from 'zod';
import { tool } from '@langchain/core/tools';

export const createTools = loot => [
  tool(
    async ({ month }) => {
      return await loot.send('get-budget-month', { month });
    },
    {
      name: 'get_budget_month',
      description: 'Get budget details for a specific month (YYYY-MM).',
      schema: z.object({ month: z.string().regex(/^\d{4}-\d{2}$/) }),
    },
  ),
  // ... more tools
];
```

## Security Domain

### Applicable ASVS Categories

| ASVS Category       | Applies | Standard Control                                   |
| ------------------- | ------- | -------------------------------------------------- |
| V2 Authentication   | yes     | Use existing sync-server session validation.       |
| V5 Input Validation | yes     | Zod for tool inputs; AI output schema enforcement. |
| V6 Cryptography     | yes     | `crypto` AES-256-GCM for keys at rest.             |

### Known Threat Patterns

| Pattern             | STRIDE                 | Standard Mitigation                      |
| ------------------- | ---------------------- | ---------------------------------------- |
| Data Leakage        | Information Disclosure | Worker isolation; restricted tool scope. |
| Unauthorized Action | Elevation of Privilege | 3-Level execution model (L1/L2/L3).      |

## Assumptions Log

| #   | Claim                                                    | Section  | Risk if Wrong                              |
| --- | -------------------------------------------------------- | -------- | ------------------------------------------ |
| A1  | Worker Threads are efficient enough for this scale       | Summary  | Latency issues if too slow.                |
| A2  | Users will be willing to share E2EE keys for AI features | Security | Low adoption if privacy concerns dominate. |

## Sources

### Primary (HIGH confidence)

- `packages/sync-server/src/app.ts` - Checked existing route structure.
- `packages/loot-core/src/server/main.ts` - Verified global state/init patterns.
- `packages/api/index.ts` - Verified high-level API usage.
- LangChain Official Documentation - [CITED: js.langchain.com]

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH - LangChain is standard.
- Architecture: HIGH - Isolation is necessary due to `loot-core` internals.
- Pitfalls: MEDIUM - Based on known `actual` architecture.

**Research date:** 2026-04-25
**Valid until:** 2026-05-25
