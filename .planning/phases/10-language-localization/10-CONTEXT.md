# Phase 10: Language & Localization — Context

**Gathered:** 2026-04-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Make the AI agent language-aware (LANG-01) and translate all user-visible labels in the AgentSidebar UI to Portuguese (LANG-02). No new agent capabilities, no new backend routes, no full app translation — chat polish only.

</domain>

<decisions>
## Implementation Decisions

### LANG-01: Language-Aware Agent Responses

- **D-01:** The existing system prompt instruction "Always respond in the same language the user writes in" is **sufficient for v1.3**. No server-side language detection or per-request language injection needed — this is over-engineering for the current milestone.
- **D-02:** No explicit language persistence mechanism. User writes in Portuguese → agent replies in Portuguese automatically. System prompt handles this. Keep simple.
- **D-03:** No changes needed to `prompts.ts` — the instruction is already present and correct.

### LANG-02: PT-BR Locale File

- **D-04:** Create a **minimal `pt-BR.json`** at `packages/desktop-client/locale/pt-BR.json` containing only the AI-specific strings added by this project (~18 strings total). Do NOT attempt a full app translation — that's out of scope for v1.3.
- **D-05:** The locale file must cover strings from the three AI components: `AgentSidebar.tsx`, `AIOnboarding.tsx`, and `AISettings.tsx`. All strings in these files already use `t()` — only the translation file is missing.
- **D-06:** Strings not covered by the AI-specific locale file (the rest of the app UI) will continue to use English keys as fallback. This is acceptable for v1.3.

### Strings to Translate (pt-BR.json content)

AI strings to include:

| English key                                                                                                            | Portuguese translation                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `AI Agent`                                                                                                             | `Agente IA`                                                                                                                       |
| `You`                                                                                                                  | `Você`                                                                                                                            |
| `AI`                                                                                                                   | `IA`                                                                                                                              |
| `Please open a budget first.`                                                                                          | `Por favor, abra um orçamento primeiro.`                                                                                          |
| `Ask me anything about your budget...`                                                                                 | `Pergunte qualquer coisa sobre seu orçamento...`                                                                                  |
| `Fetching...`                                                                                                          | `Buscando...`                                                                                                                     |
| `Send`                                                                                                                 | `Enviar`                                                                                                                          |
| `Could not get response from AI Agent.`                                                                                | `Não foi possível obter resposta do Agente IA.`                                                                                   |
| `Error: `                                                                                                              | `Erro: `                                                                                                                          |
| `Enable AI Features`                                                                                                   | `Ativar Recursos de IA`                                                                                                           |
| `By enabling AI, you allow our agent to analyze your transaction data to provide insights and automation suggestions.` | `Ao ativar a IA, você permite que nosso agente analise seus dados de transações para fornecer insights e sugestões de automação.` |
| `Enable AI`                                                                                                            | `Ativar IA`                                                                                                                       |
| `Not now`                                                                                                              | `Agora não`                                                                                                                       |
| `AI Settings`                                                                                                          | `Configurações de IA`                                                                                                             |
| `Gemini API Key`                                                                                                       | `Chave de API Gemini`                                                                                                             |
| `Save Gemini`                                                                                                          | `Salvar Gemini`                                                                                                                   |
| `Claude API Key`                                                                                                       | `Chave de API Claude`                                                                                                             |
| `Save Claude`                                                                                                          | `Salvar Claude`                                                                                                                   |
| `Saved successfully!`                                                                                                  | `Salvo com sucesso!`                                                                                                              |

### Claude's Discretion

- Exact wording of Portuguese translations (the table above is a starting point — planner can refine)
- Whether to include a few common generic strings that appear in the AI components (`'Error'`, etc.) if they happen to be missing from any upstream translation

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### i18n System

- `packages/desktop-client/src/i18n.ts` — i18n initialization; locale files loaded via `import.meta.glob(['/locale/*.json'])`
- `packages/desktop-client/src/languages.ts` — glob pattern that determines where locale files live (`/locale/*.json` = `packages/desktop-client/locale/*.json`)
- `packages/desktop-client/src/components/settings/LanguageSettings.tsx` — confirms `pt-BR` is an expected locale; has display name override

### AI Components (strings to translate)

- `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` — primary chat UI; all strings use `t()`
- `packages/desktop-client/src/components/AIOnboarding.tsx` — opt-in flow; all strings use `t()`
- `packages/desktop-client/src/components/settings/AISettings.tsx` — API key management; all strings use `t()`

### Agent System Prompt

- `packages/sync-server/src/ai/prompts.ts` — contains "Always respond in the same language the user writes in" (already implemented; no changes needed for LANG-01)

</canonical_refs>

<code_context>

## Existing Code Insights

### Reusable Assets

- `i18n.ts` + `languages.ts`: fully functional i18n setup — just add the locale file, no code changes needed
- `setI18NextLanguage`: already handles `pt-BR` resolution and fallback chains
- `useTranslation()`: already imported in all three AI components — no import changes needed

### Established Patterns

- Locale files live at `packages/desktop-client/locale/{lang}.json` (resolved via `import.meta.glob`)
- Keys are natural-language English strings (not dot-notation IDs) — e.g., `"Send"` not `"sidebar.send"`
- The `t()` function falls back to the key itself when no translation exists — so untranslated strings silently show English

### Integration Points

- New locale file `packages/desktop-client/locale/pt-BR.json` is the only file that needs to be created
- No changes to any TypeScript source files for LANG-02 (all `t()` wrapping already done)
- No backend changes needed for LANG-01 (system prompt already handles this)

</code_context>

<specifics>
## Specific Ideas

- User explicitly said: "Mantenha simples" (keep it simple) — no over-engineering for v1.3
- System prompt language instruction is already correct and sufficient — don't add server-side detection
- Minimal locale file only — not a full app translation
- The goal is the chat sidebar speaks Portuguese when the user's app language is set to pt-BR

</specifics>

<deferred>
## Deferred Ideas

- Full app pt-BR translation (all components, not just AI ones) — this belongs to a future translation/localization milestone
- Server-side language detection and explicit per-request language injection — deferred to future if system prompt proves insufficient
- Language preference persistence (localStorage or server-side) — deemed unnecessary for v1.3

</deferred>

---

_Phase: 10-language-localization_
_Context gathered: 2026-04-25_
