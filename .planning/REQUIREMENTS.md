# Requirements: v1.1 AI Agent Integration

## Architecture & Framework (ARCH)

- [ ] **ARCH-01**: Agent logic implemented as a backend service integrated with `sync-server`.
- [ ] **ARCH-02**: Orchestration layer implemented using LangChain.
- [ ] **ARCH-03**: System supports multiple LLM providers (Google Gemini, Anthropic Claude) with fallback/switching.

## Tooling & Capabilities (TOOL)

- [ ] **TOOL-01**: Tool Definition Layer sits between the agent and `loot-core` APIs.
- [ ] **TOOL-02**: Agent outputs structured JSON matching the Actual Budget report schema exclusively (no HTML/React).
- [ ] **TOOL-03**: Agent can create dashboards automatically based on financial data.
- [ ] **TOOL-04**: Agent can generate customized reports based on user queries.
- [ ] **TOOL-05**: Agent can classify transactions and suggest/create automation rules.
- [ ] **TOOL-06**: Agent can trigger account synchronization.

## Security & Privacy (SEC)

- [ ] **SEC-01**: User API keys are stored in the backend and encrypted at rest (e.g., AES).
- [ ] **SEC-02**: Explicit user opt-in required before sending financial data to LLMs.
- [ ] **SEC-03**: Users can configure privacy controls (e.g., exclude transaction descriptions).

## UI/UX Integration (UI)

- [ ] **UI-01**: Global Agent Sidebar for persistent, context-aware interaction.
- [ ] **UI-02**: Natural language input integrated into the global Search bar.
- [ ] **UI-03**: Embedded AI actions available contextually (e.g., "Generate Insights", "Auto-classify").
- [ ] **UI-04**: 3-Level Execution Model: L1 (Suggestions), L2 (Quick Confirmation), L3 (Strict Confirmation with preview for destructive actions).
- [ ] **UI-05**: User configuration panel for AI settings and automations.

## Traceability

| Requirement | Phase   | Status  |
| ----------- | ------- | ------- |
| ARCH-01     | Phase 4 | Pending |
| ARCH-02     | Phase 4 | Pending |
| ARCH-03     | Phase 4 | Pending |
| TOOL-01     | Phase 4 | Pending |
| TOOL-02     | Phase 5 | Pending |
| TOOL-03     | Phase 5 | Pending |
| TOOL-04     | Phase 5 | Pending |
| TOOL-05     | Phase 5 | Pending |
| TOOL-06     | Phase 5 | Pending |
| SEC-01      | Phase 4 | Pending |
| SEC-02      | Phase 4 | Pending |
| SEC-03      | Phase 6 | Pending |
| UI-01       | Phase 6 | Pending |
| UI-02       | Phase 6 | Pending |
| UI-03       | Phase 6 | Pending |
| UI-04       | Phase 6 | Pending |
| UI-05       | Phase 6 | Pending |
