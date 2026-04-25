# Project Research Summary: AI Backend Foundation

**Project:** Actual Budget - AI Backend Foundation
**Domain:** AI Backend Architecture / Financial Agent
**Researched:** 2026-04-25
**Confidence:** HIGH

## Executive Summary

The AI Backend Foundation project establishes a secure, isolated, and scalable infrastructure for integrating LLM-driven agents into the Actual Budget ecosystem. Experts in the field build financial AI agents by decoupling the orchestration layer from the business logic, using frameworks like LangChain to manage tool calling and reasoning, while enforcing strict semantic interfaces to prevent unauthorized data access.

The recommended approach involves integrating the AI Agent directly into the `sync-server` but executing all budget-sensitive operations within isolated **Node.js Worker Threads**. This architecture is necessitated by the global state management within `loot-core`, ensuring that concurrent user sessions do not contaminate each other. A dedicated **Semantic Tool Layer** will bridge the agent to the core API, providing high-level, validated actions rather than raw database access.

Key risks identified include global state contamination, PII leakage to LLM providers, and prompt injection through financial transaction data. These are mitigated by the Worker Thread isolation, a mandatory redaction layer, and a **3-Level Execution Model** (Suggestions, Quick Confirm, Strict Confirm) that ensures human-in-the-loop safety for destructive operations.

## Key Findings

### Recommended Stack

The stack leverages industry-standard orchestration and validation libraries, prioritizing safety and developer productivity.

**Core technologies:**

- **LangChain (^0.3.0):** Agent orchestration — Handles multi-step reasoning, tool calling, and provider fallbacks.
- **@langchain/google-genai & @langchain/anthropic:** LLM Providers — Official integrations for Gemini and Claude.
- **Zod (^3.23.0):** Schema validation — Mandatory for tool input/output safety and structured JSON generation.
- **Node.js Worker Threads:** Isolation — Prevents `loot-core` global state contamination between user requests.
- **node:crypto (AES-256-GCM):** Security — Standard for encrypting API keys and user tokens at rest.

### Expected Features

**Must have (table stakes):**

- **Isolated Execution:** Every budget interaction runs in a clean, per-request worker thread.
- **Secure Key Storage:** Encrypted storage of LLM API keys and budget-specific E2EE tokens.
- **3-Level Execution Model:** Tiered safety levels (Suggestions, Quick Confirm, Strict Confirm).
- **Structured JSON Output:** Deterministic report generation matching Actual Budget's schema.

**Should have (competitive):**

- **Semantic Tooling:** High-level tools like `classify_transactions` or `reconcile_period` instead of raw API proxies.
- **Provider Fallbacks:** Automatic switching between Gemini and Claude if one service is unavailable.

**Defer (v2+):**

- **Frontend UI:** All UI components (sidebar, chat interface) are out of scope for this backend phase.
- **Advanced Insights:** Complex trend analysis and proactive automation.

### Architecture Approach

The AI Agent is implemented as a module within `sync-server`. When a request is received, the main thread validates the session and spawns a Worker Thread. This worker initializes a fresh instance of `loot-core`, loads the specific budget using decrypted keys, and runs the LangChain agent with a restricted toolset.

**Major components:**

1. **AI Entry Point (Express):** Handles session validation and worker orchestration.
2. **Worker Thread Logic:** Provides process-level isolation for `loot-core` and LLM agent execution.
3. **Semantic Tool Layer:** Maps agent requests to core handlers with strict Zod validation.
4. **Security Module:** Manages AES-256-GCM encryption/decryption for sensitive keys.

### Critical Pitfalls

1. **Global State Contamination:** Loading multiple budgets in one process overwrites internal caches. **Avoidance:** Use Worker Threads for every budget-interacting request.
2. **PII Leakage:** Sending raw transaction descriptions to LLMs. **Avoidance:** Use a mandatory redaction layer (e.g., `redactum`) before sending data to providers.
3. **Indirect Prompt Injection:** Malicious transaction descriptions acting as instructions. **Avoidance:** Use prompt delimiters and strict schema validation for all tool outputs.
4. **Runaway Agent Loops:** Agents stuck in recursive tool calls. **Avoidance:** Implement LangChain `toolCallLimitMiddleware`.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Secure Key & Infrastructure Setup

**Rationale:** Foundations for encryption and basic `sync-server` integration must exist before the agent.
**Delivers:** Encrypted storage in `account.sqlite` and API key management endpoints.
**Addresses:** Secure Key Management.
**Avoids:** Insecure Key Management pitfalls.

### Phase 2: Worker Isolation & core Integration

**Rationale:** Technical prerequisite for running `loot-core` reliably in a multi-tenant backend.
**Delivers:** Worker Thread pool and logic to spin up isolated `loot-core` instances.
**Uses:** `worker_threads`, `@actual-app/core`.
**Implements:** Isolation Architecture.

### Phase 3: Semantic Tool Layer Implementation

**Rationale:** Defines the interface between the AI and the budget data.
**Delivers:** A set of Zod-validated tools (classification, retrieval, reporting).
**Addresses:** Semantic Tooling, Tool Access Control.
**Avoids:** The "Proxy Tool" Security Gap.

### Phase 4: Agent Orchestration & Safety Guardrails

**Rationale:** The final assembly of the "brain" with all safety nets in place.
**Delivers:** LangChain agent integration, fallback strategies, and redaction logic.
**Uses:** LangChain, Redactum, Gemini/Claude APIs.
**Implements:** 3-Level Execution Model.

### Phase Ordering Rationale

The order prioritizes **Security (P1) -> Reliability (P2) -> Capability (P3/P4)**. By solving isolation first (P2), we avoid architectural rework later when multi-user bugs would inevitably emerge from `loot-core`'s global state.

### Research Flags

Phases likely needing deeper research during planning:

- **Phase 2 (Worker Isolation):** Performance overhead of spawning workers per-request and potential for a worker pool.
- **Phase 4 (Redaction Logic):** Efficacy of different PII redaction strategies for financial data.

Phases with standard patterns (skip research-phase):

- **Phase 1 (Encryption):** Standard Node.js `crypto` patterns are well-understood.
- **Phase 3 (Tool Layer):** Standard LangChain `StructuredTool` patterns.

## Confidence Assessment

| Area         | Confidence | Notes                                                                  |
| ------------ | ---------- | ---------------------------------------------------------------------- |
| Stack        | HIGH       | LangChain and Zod are industry standards.                              |
| Features     | HIGH       | Well-defined based on PROJECT.md requirements.                         |
| Architecture | HIGH       | Worker Threads are the only viable solution for `loot-core` isolation. |
| Pitfalls     | HIGH       | Risks are well-documented in LLM security literature.                  |

**Overall confidence:** HIGH

### Gaps to Address

- **Worker Pool Efficiency:** Research if a persistent worker pool is better than per-request spawning.
- **AQL Scoping:** Validate the extent to which raw AQL tools can be safely exposed even with delimiters.

## Sources

### Primary (HIGH confidence)

- `packages/sync-server/src/app.ts` — Checked existing route structure.
- `packages/loot-core/src/server/main.ts` — Verified global state patterns.
- LangChain Documentation — Verified middleware and tool patterns.
- OWASP Top 10 for LLMs — Informed pitfall mitigation strategies.

### Secondary (MEDIUM confidence)

- `redactum` / `llmverify` — Library capabilities for PII masking.
- `argon2` — Best practice for key derivation.

---

_Research completed: 2026-04-25_
_Ready for roadmap: yes_
