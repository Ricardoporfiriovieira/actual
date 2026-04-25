# Requirements: v1.2 AI Chat — Working End-to-End

**Defined:** 2026-04-25
**Core Value:** Continuous improvement of Actual Budget through targeted features and integrations.

## v1.2 Requirements

### Worker Initialization (WORKER)

- [ ] **WORKER-01**: `AIWorkerManager` completes `LOAD_BUDGET` sequence before processing any `QUERY_AGENT` call
- [ ] **WORKER-02**: Worker surfaces a clear error to the caller when budget loading fails (no silent hang)

### Chat Flow (CHAT)

- [ ] **CHAT-01**: User sends a message in `AgentSidebar` and receives an agent response rendered in the UI
- [ ] **CHAT-02**: `AgentSidebar` includes the current budget ID in each `/ai/query` request
- [ ] **CHAT-03**: Conversation history is visible in the sidebar across page navigations

### Budget Data Access (DATA)

- [ ] **DATA-01**: Agent tools can retrieve transactions from the currently loaded budget
- [ ] **DATA-02**: Agent tools can retrieve account balances and metadata from the loaded budget

### Onboarding (ONBOARD)

- [ ] **ONBOARD-01**: User completes `AIOnboarding` opt-in flow and chat UI becomes accessible
- [ ] **ONBOARD-02**: Users who have not opted in see the onboarding prompt when opening the sidebar

## Future Requirements

### Insights & Automation

- **TOOL-02**: Agent outputs structured JSON matching the Actual Budget report schema
- **TOOL-03**: Agent can create dashboards automatically based on financial data
- **TOOL-04**: Agent can generate customized reports based on user queries
- **TOOL-05**: Agent can classify transactions and suggest automation rules
- **TOOL-06**: Agent can trigger account synchronization

### UI Extensions

- **UI-02**: Natural language input integrated into the global Search bar
- **UI-03**: Embedded AI actions available contextually (e.g., "Generate Insights", "Auto-classify")
- **UI-04**: 3-Level Execution Model (L1 Suggestions, L2 Quick Confirm, L3 Strict Confirm)
- **UI-05**: User configuration panel for AI settings and automations

## Out of Scope

| Feature                                        | Reason                                                 |
| ---------------------------------------------- | ------------------------------------------------------ |
| Direct frontend LLM calls                      | Security risk — API keys must stay in backend          |
| Unstructured UI generation (HTML/React output) | Deterministic rendering requires JSON only             |
| Streaming responses                            | Adds complexity; batched responses sufficient for v1.2 |
| Multi-budget context switching in one session  | Single active budget per session is sufficient         |

## Traceability

| Requirement | Phase   | Status  |
| ----------- | ------- | ------- |
| WORKER-01   | Phase 7 | Pending |
| WORKER-02   | Phase 7 | Pending |
| DATA-01     | Phase 7 | Pending |
| DATA-02     | Phase 7 | Pending |
| ONBOARD-01  | Phase 8 | Pending |
| ONBOARD-02  | Phase 8 | Pending |
| CHAT-01     | Phase 9 | Pending |
| CHAT-02     | Phase 9 | Pending |
| CHAT-03     | Phase 9 | Pending |

**Coverage:**

- v1.2 requirements: 9 total
- Mapped to phases: 9
- Unmapped: 0

---

_Requirements defined: 2026-04-25_
_Last updated: 2026-04-25 — v1.2 roadmap created, all requirements mapped_
