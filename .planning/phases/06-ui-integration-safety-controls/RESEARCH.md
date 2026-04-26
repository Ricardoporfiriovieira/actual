# Phase 06: UI Integration & Safety Controls - Research

**Researched:** 2025-05-15
**Domain:** AI Agent UI Integration, React State, Safety Patterns
**Confidence:** HIGH

## Summary

This research investigates the integration of AI-driven chat interfaces into the existing Actual budget application, focusing on sidebar-based UI, interaction with the application's global state, and safety confirmations.

The Actual codebase utilizes a React-based architecture with an asynchronous bridge to a server-side core (`loot-core`). Actions and global state modifications are triggered via a `send` function from `@actual-app/core/platform/client/connection`, which interfaces with handler functions on the server.

**Primary recommendation:** Integrate the AI Agent chat via a sidebar provider that leverages the existing `SidebarProvider` to maintain consistent application layout. Use the `send` utility for all state-mutating AI actions, wrapping them in a standardized confirmation component to implement the required safety levels.

## Architectural Responsibility Map

| Capability             | Primary Tier     | Secondary Tier   | Rationale                                    |
| ---------------------- | ---------------- | ---------------- | -------------------------------------------- |
| Chat UI                | Browser / Client | —                | Interactive, state-dependent UI.             |
| AI Agent Orchestration | API / Backend    | —                | Secure, authenticated access to data/models. |
| State Modification     | API / Backend    | Browser / Client | Mutators reside in `loot-core` server.       |
| Safety Confirmations   | Browser / Client | —                | UI-based user interaction.                   |

## Standard Stack

### Core

| Library       | Version  | Purpose               | Why Standard                               |
| ------------- | -------- | --------------------- | ------------------------------------------ |
| React         | 18+      | UI Framework          | Project standard.                          |
| Actual `send` | Internal | Backend Communication | Bridges client actions to server mutators. |

### Supporting

| Library                  | Version     | Purpose       | When to Use                |
| ------------------------ | ----------- | ------------- | -------------------------- |
| `@radix-ui/react-dialog` | Project Std | Confirmations | For safety dialogs.        |
| `@actual-app/components` | Project Std | Styling       | For consistent sidebar UI. |

## Architecture Patterns

### Recommended Project Structure

```
src/
├── components/
│   ├── ai-agent/
│   │   ├── ChatSidebar.tsx     # Sidebar container
│   │   ├── SafetyDialog.tsx    # Multi-level confirmation modal
│   │   └── ChatMessage.tsx
│   └── sidebar/                # Existing sidebar components
└── hooks/
    └── useAiAction.ts          # Hook to send actions safely
```

### Pattern 1: Safe Action Execution

**What:** Wrapping `send` calls in a confirmation flow.
**When to use:** Whenever the AI initiates a state mutation (e.g., categorizing transactions).
**Example:**

```typescript
async function executeSafeAction(type: string, data: any) {
  const confirmed = await requestConfirmation(type, data); // L1/L2/L3 check
  if (confirmed) {
    await send(type, data);
  }
}
```

### Safety Levels (Confirmations)

- **L1 (Suggestion):** Non-blocking notification or "Undo" button after action.
- **L2 (Quick Confirmation):** One-click confirmation button in the chat interface.
- **L3 (Strict Confirmation):** Full-screen or modal dialog requiring explicit consent for sensitive operations (e.g., batch transaction delete).

## Don't Hand-Roll

| Problem      | Don't Build         | Use Instead              | Why                                         |
| ------------ | ------------------- | ------------------------ | ------------------------------------------- |
| Backend Comm | `fetch` / `axios`   | `send`                   | The project uses a custom messaging bridge. |
| Modal UI     | Custom `div` modals | `@radix-ui/react-dialog` | Accessibility, focus management.            |

## Runtime State Inventory

| Category            | Items Found     | Action Required |
| ------------------- | --------------- | --------------- |
| Stored data         | None — verified | N/A             |
| Live service config | None — verified | N/A             |
| OS-registered state | None — verified | N/A             |
| Secrets/env vars    | None — verified | N/A             |
| Build artifacts     | None — verified | N/A             |

## Common Pitfalls

### Pitfall 1: Unsynchronized State

**What goes wrong:** The UI shows old data after an AI-triggered action.
**Why it happens:** The `send` call succeeds but the local React state (via `useSpreadsheet` or similar hooks) does not re-fetch.
**How to avoid:** Ensure AI actions that modify data trigger a re-render by invoking the appropriate mutator handlers and re-fetching data.

## Code Examples

### Sending an Action Safely

```typescript
import { send } from '@actual-app/core/platform/client/connection';

// Example of triggering a mutator
const handleAiAction = async (transactionId: string) => {
  // 1. Safety check
  const isSafe = await promptUserForAction(transactionId);

  if (isSafe) {
    // 2. Perform action
    await send('transactions-batch-update', {
      updated: [{ id: transactionId, description: 'AI Updated' }],
    });
  }
};
```

## Assumptions Log

| #   | Claim                                              | Section       | Risk if Wrong                              |
| --- | -------------------------------------------------- | ------------- | ------------------------------------------ |
| A1  | `send` is the correct way to trigger all mutators. | Code Examples | Action might not be persisted or undoable. |

## Open Questions

1. **How to integrate with global mutator context for undo?**
   - Need to investigate if `send` allows passing custom mutator context.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
| ---------- | ----------- | --------- | ------- | -------- |
| `send`     | Mutators    | ✓         | N/A     | None     |

## Validation Architecture

### Test Framework

| Property  | Value  |
| --------- | ------ |
| Framework | Vitest |

### Phase Requirements → Test Map

| Req ID | Behavior              | Test Type | Automated Command | File Exists? |
| ------ | --------------------- | --------- | ----------------- | ------------ |
| AI-01  | Safe Action Execution | Unit      | `vitest`          | ❌           |

## Security Domain

### Applicable ASVS Categories

| ASVS Category       | Applies | Standard Control  |
| ------------------- | ------- | ----------------- |
| V5 Input Validation | yes     | `send` validation |
| V6 Cryptography     | N/A     | N/A               |

### Known Threat Patterns

- **Prompt Injection:** Sanitize AI output before passing to `send`.
- **Unauthorized Actions:** Backend must validate the AI-triggered actions.

## Sources

### Primary (HIGH confidence)

- `packages/loot-core/src/server/mutators.ts` - Mutator implementation.
- `packages/desktop-client/src/hooks/useTransactionBatchActions.ts` - `send` usage pattern.

### Secondary (MEDIUM confidence)

- `packages/desktop-client/src/components/sidebar/SidebarProvider.tsx` - Sidebar state pattern.
