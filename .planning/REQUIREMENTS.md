# Requirements: v1.3 AI Chat Polish

**Defined:** 2026-04-25
**Core Value:** Continuous improvement of Actual Budget through targeted features and integrations.

## v1.3 Requirements

### Language & Localization (LANG)

- [ ] **LANG-01**: Agent responds in the same language the user's message is written in (language-aware replies)
- [ ] **LANG-02**: All user-visible labels in AgentSidebar are in Portuguese (no hardcoded English strings)

### Response Formatting (FORMAT)

- [ ] **FORMAT-01**: Agent response Markdown (bold, lists, code blocks) renders correctly in the chat UI
- [ ] **FORMAT-02**: Monetary values in agent responses display as R$ 1.234,56
- [ ] **FORMAT-03**: User messages and agent messages have clear visual distinction in the chat layout

### Interaction Feedback (UX)

- [ ] **UX-01**: A loading indicator is visible in the sidebar while the agent is processing a message

## Future Requirements

### Insights & Automation (carry-over from v1.2 future scope)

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

### Onboarding (deferred — currently working)

- **ONBOARD-01**: User completes AIOnboarding opt-in flow and chat UI becomes accessible
- **ONBOARD-02**: Users who have not opted in see the onboarding prompt when opening the sidebar

## Out of Scope

| Feature                                        | Reason                                                 |
| ---------------------------------------------- | ------------------------------------------------------ |
| Streaming responses                            | Adds complexity; batched responses sufficient for v1.3 |
| Direct frontend LLM calls                      | Security risk — API keys must stay in backend          |
| Unstructured UI generation (HTML/React output) | Deterministic rendering requires JSON only             |
| New agent tools or capabilities                | Polish first, expand later                             |

## Traceability

| Requirement | Phase    | Status  |
| ----------- | -------- | ------- |
| LANG-01     | Phase 10 | Pending |
| LANG-02     | Phase 10 | Pending |
| FORMAT-01   | Phase 11 | Pending |
| FORMAT-02   | Phase 11 | Pending |
| FORMAT-03   | Phase 11 | Pending |
| UX-01       | Phase 11 | Pending |

**Coverage:**

- v1.3 requirements: 6 total
- Mapped to phases: 6 (100%)
- Unmapped: 0

---

_Requirements defined: 2026-04-25_
_Last updated: 2026-04-25 — v1.3 roadmap created (Phases 10-11)_
