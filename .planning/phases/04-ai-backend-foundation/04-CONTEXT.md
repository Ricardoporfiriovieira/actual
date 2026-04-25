# Phase 4: AI Backend Foundation - Context

**Gathered:** 2026-04-25
**Status:** Ready for planning

<domain>
## Phase Boundary
This phase establishes the foundational backend architecture for the AI Agent. It includes setting up the LangChain orchestration layer, integrating LLM providers (Gemini/Claude), implementing secure API key management, and building the first set of "Semantic Tools" (Tool Definition Layer) that interface with `loot-core`.

</domain>

<decisions>
## Implementation Decisions

### AI Architecture

- **Provider:** Support Google Gemini and Anthropic Claude with fallback strategies.
- **Framework:** Use LangChain for orchestration, tool calling, and multi-step reasoning.
- **Location:** Backend service integrated with `sync-server`.

### Tool Definition Layer

- **Architecture:** Agent -> Tool Layer -> `loot-core` APIs.
- **Nature:** Tools must be semantic (business-oriented) and strictly validated.
- **Output:** Agent returns structured JSON only (Actual Budget report schema).

### Security & Privacy

- **Key Storage:** Stored in backend, encrypted at rest (AES). Never in frontend.
- **Opt-in:** Explicit user opt-in required before sending financial data.
- **Data Minimization:** Apply anonymization where possible.

### Execution Model

- **3-Level Model:** L1 (Suggestions), L2 (Quick Confirmation), L3 (Strict Confirmation for destructive/sensitive actions).
- **Preview:** Mandatory preview before execution for sensitive actions.

</decisions>

<canonical_refs>

## Canonical References

### Project Docs

- `.planning/PROJECT.md`
- `.planning/REQUIREMENTS.md`
- `.planning/ROADMAP.md`

### Tech Stack

- LangChain Documentation
- `loot-core` API patterns (found in `packages/loot-core/src/server/accounts/sync.ts` and related files)

</canonical_refs>

<specifics>
## Specific Ideas
- The agent should feel like a "capability" rather than a "place".
- Controlled Automation: User-configurable permissions for auto-classification vs rule creation.

</specifics>

<deferred>
## Deferred Ideas
- Frontend UI components (Sidebar, Search bar) are in Phase 6.
- Advanced insight generation and complex report automation are in Phase 5.

</deferred>

---

_Phase: 04-ai-backend-foundation_
_Context gathered: 2026-04-25 via user technical specification_
