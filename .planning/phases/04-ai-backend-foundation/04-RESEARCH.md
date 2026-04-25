# Phase 4: AI Backend Foundation - Research

**Researched:** 2026-04-25
**Domain:** AI Orchestration & Secure Key Management
**Confidence:** HIGH

## Summary

This research establishes the technology stack and architectural patterns for the AI Backend Foundation. The core of the system will use **LangChain JS** (v1.x) for agent orchestration, leveraging its high-level `createAgent` and `tool` APIs. Secure key management will be handled by the built-in Node.js `crypto` module using **AES-256-GCM** for encryption at rest, with **Argon2** for robust key derivation.

**Primary recommendation:** Use the top-level `langchain` package for simplified agent creation and implement model fallbacks using the `.withFallbacks()` method to ensure high availability across Gemini and Claude.

<user_constraints>

## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Provider:** Support Google Gemini and Anthropic Claude with fallback strategies.
- **Framework:** Use LangChain for orchestration, tool calling, and multi-step reasoning.
- **Location:** Backend service integrated with `sync-server`.
- **Tool Architecture:** Agent -> Tool Layer -> `loot-core` APIs.
- **Output:** Agent returns structured JSON only (Actual Budget report schema).
- **Security:** Key Storage in backend, encrypted at rest (AES). Never in frontend.
- **Execution Model:** 3-Level Model (Suggestions, Quick Confirmation, Strict Confirmation).

### the agent's Discretion

- Specific LangChain library selection and versions.
- Encryption package choice (Node.js ecosystem).
- Implementation details of the fallback strategy.

### Deferred Ideas (OUT OF SCOPE)

- Frontend UI components (Sidebar, Search bar).
- Advanced insight generation and complex report automation (Phase 5).
  </user_constraints>

<phase_requirements>

## Phase Requirements

| ID      | Description                                      | Research Support                                                           |
| ------- | ------------------------------------------------ | -------------------------------------------------------------------------- |
| ARCH-01 | Agent logic as backend service in `sync-server`. | Integration with Express and Node.js environment verified.                 |
| ARCH-02 | Orchestration using LangChain.                   | Identified `langchain` v1.x as the standard high-level API.                |
| ARCH-03 | Multiple LLM support with fallback.              | Validated `.withFallbacks()` as the native LangChain solution.             |
| TOOL-01 | Tool Definition Layer.                           | Identified `tool()` utility for semantic, business-oriented tool creation. |
| SEC-01  | Encrypted key storage (AES).                     | Recommended `node:crypto` (AES-256-GCM) + `argon2`.                        |
| SEC-02  | User opt-in for data sharing.                    | To be implemented in the Tool Layer/Service logic.                         |

</phase_requirements>

## Architectural Responsibility Map

| Capability                | Primary Tier | Secondary Tier | Rationale                                           |
| ------------------------- | ------------ | -------------- | --------------------------------------------------- |
| LLM API Interaction       | Backend      | —              | Security of API keys and processing overhead.       |
| Orchestration (LangChain) | Backend      | —              | Complex reasoning should not happen in the browser. |
| Tool Layer Implementation | Backend      | —              | Direct access to `loot-core` and database.          |
| API Key Encryption        | Backend      | —              | Must be encrypted at rest on the server.            |
| User Consent Management   | Database     | Backend        | Persistent storage of user opt-in status.           |

## Standard Stack

### Core

| Library                   | Version | Purpose            | Why Standard                                      |
| ------------------------- | ------- | ------------------ | ------------------------------------------------- |
| `langchain`               | 1.3.4   | Main Orchestration | High-level API for `createAgent` and `tool`.      |
| `@langchain/core`         | 1.1.41  | Base Interfaces    | Standard base for all LangChain components.       |
| `@langchain/google-genai` | 2.1.28  | Gemini Support     | Official integration for Google Gemini models.    |
| `@langchain/anthropic`    | 1.3.27  | Claude Support     | Official integration for Anthropic Claude models. |
| `zod`                     | 4.3.6   | Schema Validation  | Standard for tool input validation in LangChain.  |

### Supporting

| Library       | Version  | Purpose        | When to Use                                                    |
| ------------- | -------- | -------------- | -------------------------------------------------------------- |
| `node:crypto` | Built-in | AES Encryption | Industry standard for AES-256-GCM.                             |
| `argon2`      | 0.44.0   | Key Derivation | Securely deriving encryption keys from user passwords/secrets. |

**Installation:**

```bash
npm install langchain @langchain/core @langchain/google-genai @langchain/anthropic zod argon2
```

## Architecture Patterns

### Fallback Strategy (ARCH-03)

Use the `.withFallbacks()` method to chain models. This handles automatic switching if the primary provider is down or rate-limited.

```typescript
// Source: https://js.langchain.com/docs/how_to/fallback/
const primaryModel = new ChatGoogleGenerativeAI({ model: 'gemini-1.5-flash' });
const fallbackModel = new ChatAnthropic({ model: 'claude-3-5-sonnet-latest' });

const modelWithFallback = primaryModel.withFallbacks({
  fallbacks: [fallbackModel],
});
```

### Tool Definition (TOOL-01)

Define semantic tools that wrap `loot-core` functionality. Use the `tool()` helper for clean, Zod-validated schemas.

```typescript
import { tool } from 'langchain';
import { z } from 'zod';

const getAccountBalance = tool(
  async ({ accountId }) => {
    // Implementation calls loot-core internal API
    const balance = await internalLootApi.getBalance(accountId);
    return JSON.stringify({ balance });
  },
  {
    name: 'get_account_balance',
    description: 'Get the current balance for a specific account ID',
    schema: z.object({
      accountId: z.string().describe('The UUID of the account'),
    }),
  },
);
```

### Encryption at Rest (SEC-01)

Implement AES-256-GCM using `node:crypto`. Store the Initialization Vector (IV) and Authentication Tag alongside the ciphertext.

```typescript
// Pattern: AES-256-GCM
const encrypt = (text: string, key: Buffer) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const tag = cipher.getAuthTag();
  return {
    ciphertext: encrypted,
    iv: iv.toString('hex'),
    tag: tag.toString('hex'),
  };
};
```

## Don't Hand-Roll

| Problem         | Don't Build              | Use Instead       | Why                                                                  |
| --------------- | ------------------------ | ----------------- | -------------------------------------------------------------------- |
| Model Switching | Custom try/catch loops   | `withFallbacks`   | Built-in error handling and state management.                        |
| Encryption      | Custom XOR or simple AES | `node:crypto` GCM | Native OpenSSL bindings, handles authentication tags (tamper-proof). |
| Tool Parsing    | Manual regex/JSON parse  | `zod` + `tool()`  | Type-safe, auto-generated schemas for LLMs.                          |

## Common Pitfalls

### Pitfall 1: IV Reuse in GCM

**What goes wrong:** Using a fixed or predictable IV with the same key.
**Why it happens:** Misunderstanding of GCM requirements.
**How to avoid:** Always use `crypto.randomBytes(12)` for every encryption operation.

### Pitfall 2: Prompt Leakage in Tools

**What goes wrong:** Passing raw financial data that exceeds context limits or contains PII.
**How to avoid:** Implement data minimization in the Tool Layer; only return what the agent specifically asked for.

### Pitfall 3: Model Incompatibility with Tool Schema

**What goes wrong:** Gemini and Claude might interpret Zod descriptions differently.
**How to avoid:** Use clear, verbose descriptions in `.describe()` and test with both models.

## Security Domain

### Applicable ASVS Categories

| ASVS Category       | Applies | Standard Control                                            |
| ------------------- | ------- | ----------------------------------------------------------- |
| V5 Input Validation | yes     | `zod` validation for all tool inputs.                       |
| V6 Cryptography     | yes     | `node:crypto` AES-256-GCM.                                  |
| V2 Authentication   | yes     | `argon2` for key derivation if using user-provided secrets. |

### Known Threat Patterns for AI Stack

| Pattern                  | STRIDE                 | Standard Mitigation                               |
| ------------------------ | ---------------------- | ------------------------------------------------- |
| Prompt Injection         | Tampering              | Strict Tool schemas + System Message boundary.    |
| API Key Exposure         | Information Disclosure | AES-256-GCM encryption at rest + env vars.        |
| Unauthorized Data Access | Information Disclosure | Explicit user opt-in (SEC-02) per session/access. |

## Sources

### Primary (HIGH confidence)

- `npm view` - Package versions and existence.
- LangChain JS Official Documentation - `withFallbacks`, `createAgent`, `tool`.
- Node.js Official Documentation - `crypto` module capabilities.

### Secondary (MEDIUM confidence)

- Google Web Search - Community recommendations for AES-256-GCM in Node.js (2025).

## Metadata

**Confidence breakdown:**

- Standard stack: HIGH - Verified via npm and docs.
- Architecture: HIGH - Follows LangChain best practices.
- Pitfalls: HIGH - Standard cryptographic and LLM pitfalls.

**Research date:** 2026-04-25
**Valid until:** 2026-05-25
