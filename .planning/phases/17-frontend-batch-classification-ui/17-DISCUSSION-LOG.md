# Phase 17: Discussion Log

**Date:** 2026-05-02

## Gray Areas Identified

1. Button placement — where does "Classify with AI" live?
2. AI guard — how is the button gated for opted-in users?
3. Progress UX — how does the user see classification happening?
4. Review UI shape — where and how are suggestions reviewed?
5. Confirmation model — how does the user approve/reject individual suggestions?

## Decisions

| Area             | Decision                                                                                                        | Rationale                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Button placement | Account header toolbar (Import/Add/Filter row in Header.tsx)                                                    | Contextual — visible when looking at transactions; no new nav entry needed                       |
| AI guard         | Hidden (not rendered) unless `ai_opt_in = 1`                                                                    | Matches AgentSidebar pattern; zero noise for non-AI users                                        |
| Progress UX      | Inline button state: `"Classifying N/Total…"`, disabled while running                                           | Simplest path; no extra modal layer; review modal opens automatically on completion              |
| Review UI        | Centered modal (`pushModal()` pattern), scrollable table, checkbox/payee/amount/category columns                | Consistent with existing modals (import duplicates, confirm merge); blocks accidental navigation |
| Confirmation     | Confirm-all with deselect — all pre-checked, user unchecks unwanted rows; `[Apply Selected (N/M)]` updates live | Optimises for common case (accept most); row-level opt-out still available                       |

## Deferred Ideas

- Category dropdown per row (let user override AI suggestion inline) — deferred to Phase 18 or later; too much complexity for Phase 17
- Progress counter updates mid-call — if endpoint is synchronous, button shows `"Classifying…"` with no counter; streaming/chunking deferred
