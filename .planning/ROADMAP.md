# Roadmap: Actual Budget Enhancements

## Milestones

- ✅ **v1.0 Pluggy Integration** — Phases 1-3 (shipped)
- ✅ **v1.1 AI Backend Foundation** — Phases 4-5 (shipped)
- ✅ **v1.2 AI Chat Working End-to-End** — Phases 6-7 (shipped)
- 🚧 **v1.3 AI Chat Polish** — Phases 10-11 (in progress)

## Phases

<details>
<summary>✅ v1.0 – v1.2 (Phases 1-7) — SHIPPED</summary>

Previous milestone phases (1-7) completed. See milestone archive for details.

</details>

### 🚧 v1.3 AI Chat Polish

**Milestone Goal:** Polish the existing chat experience with proper language, structured response rendering, and interaction feedback before expanding features.

- [ ] **Phase 10: Language & Localization** — Agent responds in PT-BR; all sidebar labels translated
- [ ] **Phase 11: Chat UI Polish** — Markdown rendering, Brazilian monetary formatting, visual message layout, loading indicator

## Phase Details

### Phase 10: Language & Localization

**Goal**: Users receive agent responses in Brazilian Portuguese and the entire AgentSidebar UI speaks Portuguese
**Depends on**: Phase 7 (v1.2 — working end-to-end AI chat)
**Requirements**: LANG-01, LANG-02
**Success Criteria** (what must be TRUE):

1. User types a query in Portuguese and the agent replies in Portuguese; user types in English and the agent replies in English (language-aware)
2. Every visible label, placeholder, and button in the AgentSidebar displays in Portuguese (no English strings remain)
3. The language-aware behavior persists across page refreshes and new chat sessions

**Plans**: 1 plan

Plans:

- [ ] 10-01-PLAN.md — Verify LANG-01 system prompt + create PT-BR locale file (LANG-02)

**UI hint**: yes

### Phase 11: Chat UI Polish

**Goal**: The chat interface renders structured content correctly, displays monetary values in the Brazilian format, visually distinguishes user from agent messages, and shows feedback while the agent is thinking
**Depends on**: Phase 10
**Requirements**: FORMAT-01, FORMAT-02, FORMAT-03, UX-01
**Success Criteria** (what must be TRUE):

1. Agent responses containing Markdown (bold text, bullet lists, code blocks) render with visual formatting rather than raw symbols
2. Monetary values in agent responses display as R$ 1.234,56 (dot as thousands separator, comma as decimal)
3. User messages and agent messages are visually distinct — different alignment, color, or style makes the conversation scannable at a glance
4. A loading indicator appears in the sidebar immediately after submitting a query and disappears when the agent reply arrives
   **Plans**: TBD
   **UI hint**: yes

## Progress

| Phase                       | Milestone | Plans Complete | Status      | Completed |
| --------------------------- | --------- | -------------- | ----------- | --------- |
| 10. Language & Localization | v1.3      | 0/1            | In planning | -         |
| 11. Chat UI Polish          | v1.3      | 0/TBD          | Not started | -         |
