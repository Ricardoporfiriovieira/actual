# Phase 4: AI Backend Foundation - Context

**Gathered:** 2026-04-25
**Status:** Ready for planning

<domain>
## Phase Boundary
This phase establishes the foundational backend architecture for the AI Agent. It includes setting up the LangChain orchestration layer, integrating LLM providers (Gemini/Claude), implementing secure API key management, and building the first set of "Semantic Tools" (Tool Definition Layer) that interface with `loot-core`.

The core deliverable is a functional AI worker service inside `sync-server` capable of executing tools against budget data.

</domain>

<decisions>
## Implementation Decisions

### Data Access Architecture

- **D-01:** **Bundle @actual-app/core.** `sync-server` will include `@actual-app/core` as a dependency.
- **D-02:** **Node.js Polyfills.** Provide the necessary platform polyfills (fs, sqlite, etc.) to allow `loot-core` to run within the `sync-server` Node.js environment.
- **D-03:** **On-demand Loading.** Budgets will be loaded, decrypted, and initialized for each AI request/session and unloaded thereafter to ensure scalability and isolation.

### Tool Definition Layer

- **D-04:** **High-level APIs only.** The AI will interact with budget data exclusively through semantic, high-level business APIs (e.g., `addTransaction`, `getBudgetBalance`). Direct raw AQL or SQL generation by the LLM is prohibited for mutations.
- **D-05:** **JSON-only Output.** All tool outputs and agent responses must conform to structured JSON (Actual Budget report schema).

### Security & Privacy

- **D-06:** **Global Opt-in.** Users will enable AI features via a global setting. Once enabled, relevant data can be sent to the configured LLM provider.
- **D-07:** **Session Auth.** The AI endpoints will reuse existing `sync-server` session cookies for authentication.
- **D-08:** **Encrypted Key Management.** Provider API keys are stored in the backend, encrypted at rest using AES.

### AI History & Context

- **D-09:** **Server-side Persistence.** Conversation history will be stored on the server (e.g., in `account.sqlite` or a dedicated `ai_history.sqlite`) to ensure cross-device availability and keep the client stateless.

### Error Handling & Reliability

- **D-10:** **Hybrid Error Recovery.** If the LLM hallucinates (e.g., calls a non-existent tool) or fails, the backend will attempt one internal self-correction retry with an updated prompt before returning an error to the user.

</decisions>

<canonical_refs>

## Canonical References

### Project Docs

- `.planning/PROJECT.md`
- `.planning/REQUIREMENTS.md`
- `.planning/ROADMAP.md`

### Tech Stack & Integration

- `packages/loot-core/package.json` — Dependency and platform mapping.
- `packages/sync-server/package.json` — Base for AI backend integration.
- `packages/loot-core/src/server/accounts/sync.ts` — Reference for sync logic.

</canonical_refs>

<specifics>
## Specific Ideas
- The AI should be accessible via `sync-server` endpoints that the frontend can call.
- The foundation must support both Google Gemini and Anthropic Claude.

</specifics>

<deferred>
## Deferred Ideas
- **Frontend UI:** Global Sidebar and Search bar integration (Phase 6).
- **Advanced Features:** Automated dashboard creation and complex report generation (Phase 5).
- **Privacy Granularity:** Per-conversation data exclusion (Phase 6).

</deferred>

---

_Phase: 04-ai-backend-foundation_
_Context gathered: 2026-04-25_
