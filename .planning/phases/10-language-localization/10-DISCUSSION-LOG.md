# Phase 10: Language & Localization — Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-25
**Phase:** 10-language-localization
**Areas discussed:** Language-aware agent (LANG-01), Cross-session persistence, PT-BR locale file strategy

---

## Language-Aware Agent (LANG-01)

| Option                             | Description                                                                                                        | Selected |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------- |
| System prompt sufficient           | The existing "Always respond in the same language the user writes in" instruction in prompts.ts is enough for v1.3 | ✓        |
| Add server-side language detection | Detect language per request, inject explicit per-request instruction                                               |          |

**User's choice:** System prompt is sufficient. Adding server-side detection is over-engineering for v1.3.
**Notes:** User explicitly noted this via freeform: "Opção 1 — o system prompt já tem a instrução de idioma, adicionar detecção server-side é over-engineering para v1.3"

---

## Cross-Session Persistence

| Option                | Description                                                                         | Selected |
| --------------------- | ----------------------------------------------------------------------------------- | -------- |
| No persistence needed | System prompt handles language per request; user writes in PT → agent replies in PT | ✓        |
| Store in localStorage | Persist user's detected language preference client-side                             |          |
| Store server-side     | Save language preference in server DB per budget                                    |          |

**User's choice:** No persistence mechanism needed.
**Notes:** User explicitly stated: "A preferência de idioma não precisa persistir explicitamente. O agente já tem instrução no system prompt... Mantenha simples."

---

## PT-BR Locale File Strategy

| Option                     | Description                                    | Selected |
| -------------------------- | ---------------------------------------------- | -------- |
| Minimal AI-only pt-BR.json | Create file with ~18 AI-specific strings only  | ✓        |
| Full pt-BR.json            | Create complete translation for the entire app |          |

**User's choice:** Minimal AI-only pt-BR.json.
**Notes:** User stated: "criar arquivo pt-BR.json completo é escopo grande demais para essa milestone, que deve focar só no polish do chat."

---

## Claude's Discretion

- Exact Portuguese wording for translated strings

## Deferred Ideas

- Full app pt-BR translation
- Server-side language detection
- Language preference persistence
