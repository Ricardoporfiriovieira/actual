# Phase 23: Rule Management Tools - Context

**Gathered:** 2026-05-06
**Status:** Ready for planning
**Source:** User-provided context via /gsd-next args

<domain>
## Phase Boundary

Add four rule management tools to the AI agent (`list_rules`, `suggest_rules_for_uncategorized`, `create_rule`, `update_rule`) and update the system prompt with rule management workflow guidance. All data plumbing infrastructure was completed in Phase 22 — this phase is purely additive: tools + prompt.

**Phase 22 already shipped:**

- `BudgetPayload.rules: RuleEntity[]` in worker.ts
- `'rules-get'` case in `context.send` switch in worker.ts
- `CreateRuleAction` and `UpdateRuleAction` in `ai-actions.ts`
- AgentSidebar confirmation strip that handles `create_rule` and `update_rule` pendingActions
- `processQuery()` returns `AgentQueryResult { response, pendingActions }`

**This phase only touches:**

- `packages/sync-server/src/ai/tools/index.ts` — 4 new tool functions
- `packages/sync-server/src/ai/agent.ts` — register tools, pass ActionCollector to create_rule/update_rule
- `packages/sync-server/src/ai/prompts.ts` — system prompt rule management section

</domain>

<decisions>
## Implementation Decisions

### RULE-01: list_rules Tool

- **D-01:** Fetch rules via `context.send('rules-get')` — already wired in worker.ts from Phase 22
- **D-02:** Resolve UUIDs before returning: look up `payee_name` from `budgetData.payees`, `category_name` from `budgetData.categories` for any condition/action values that are UUIDs
- **D-03:** Return plain-language readable output. Never expose raw UUIDs to the agent/user
- **D-04:** Include in return per rule: id (for update_rule to reference), stage, conditionsOp, human-readable conditions, human-readable actions

### RULE-02: suggest_rules_for_uncategorized Tool

- **D-05:** Fetch uncategorized transactions via `context.send('get-transactions', { category: null })` or equivalent — check existing `get_uncategorized_transactions` tool implementation for correct API
- **D-06:** Group by `payee_name` (normalized/lowercased for grouping, preserve original for display)
- **D-07:** For each group, suggest: use `payee is <payeeId>` condition, `set category <categoryId>` action where category is inferred from the most common category already seen for that payee name across all transactions (or null if not deterministic)
- **D-08:** Return: `[{ payeeName, suggestedCategoryName, suggestedCategoryId, transactionCount, sampleTransactions }]`
- **D-09:** If no category can be inferred (never seen categorized), return `suggestedCategoryName: null` and let the agent ask the user

### RULE-03: create_rule Tool

- **D-10:** Parameters: `stage` ('pre' | null | 'post'), `conditionsOp` ('and' | 'or'), `conditions` (array of `{field, op, value}`), `actions` (array of `{op, field, value}`)
- **D-11:** Before queuing: validate that any UUID values in conditions/actions exist in `budgetData` (payees, categories) — return structured error if not found (e.g., `{ error: 'Unknown payee: "Netflix". Available payees: ...' }`)
- **D-12:** Queue `{ type: 'create_rule', rule: { stage, conditionsOp, conditions, actions } }` into the ActionCollector — the frontend handles `send('rule-add', action.rule)` after confirmation
- **D-13:** Pass ActionCollector to this tool via the existing `collector` pattern established in Phase 22's agent.ts (the collector is instantiated in `processQuery()` and passed to tools that need it)

### RULE-04: update_rule Tool

- **D-14:** Parameters: `ruleId` (string), `actions` (array of `{op, field, value}`) — actions-only updates per RULE-04 spec
- **D-15:** Before queuing: validate `ruleId` exists in `budgetData.rules` — return `{ error: 'Rule not found: <ruleId>. Use list_rules to see available rules.' }` if not
- **D-16:** Queue `{ type: 'update_rule', ruleId, actions }` into ActionCollector

### RULE-PROMPT-01: System Prompt Rule Management Section

- **D-17:** Add a `## RULE MANAGEMENT` section to `prompts.ts` with:
  - Full workflow: list first → check for duplicates → explain proposed rule in plain language → wait for user confirmation → create
  - Stage guidance: categorization rules → `null`, payee rename → `pre`
  - Condition guidance: `is` for known payees, `contains` for variable-suffix payees (e.g., `AMAZON.COM*XXXXXX`)
  - Examples of questions the agent should answer (in PT-BR context)
  - Never show raw UUIDs in explanations — always resolve to human-readable names

### ActionCollector Wiring (in agent.ts)

- **D-18:** The `ActionCollector` is already instantiated in `processQuery()` (Phase 22). Phase 23 tools that queue actions (`create_rule`, `update_rule`) need the collector passed as a parameter via ToolContext
- **D-19:** Existing `ToolContext` type needs a `collector: ActionCollector` field added — or the collector is captured via closure in `processQuery()`. Check Phase 22 implementation to use the same pattern
- **D-20:** `list_rules` and `suggest_rules_for_uncategorized` are read-only — they do NOT need the collector

### Claude's Discretion

- Exact format of list_rules output (table vs prose — use a readable list with clear structure)
- How to handle rules with conditions/actions that reference unknown UUIDs (legacy rules) — return the UUID in brackets like `[uuid]` rather than erroring
- Whether suggest_rules_for_uncategorized should cap output at N suggestions (cap at 10 to avoid overwhelming the user)

</decisions>

<canonical_refs>

## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Phase 22 Infrastructure (Already Shipped — Read Before Implementing)

- `packages/sync-server/src/ai/agent.ts` — `processQuery()` already instantiates ActionCollector; check how collector is currently passed to tools
- `packages/sync-server/src/ai/action-collector.ts` — ActionCollector class interface
- `packages/loot-core/src/types/ai-actions.ts` — `CreateRuleAction`, `UpdateRuleAction`, `PendingAction` union (Phase 22 expanded these)

### Files to Modify

- `packages/sync-server/src/ai/tools/index.ts` — Add 4 tool functions; check ToolContext type definition
- `packages/sync-server/src/ai/agent.ts` — Register new tools with LangChain
- `packages/sync-server/src/ai/prompts.ts` — Add rule management section to systemPrompt

### Rule Type Definitions

- `packages/loot-core/src/types/models/rule.ts` — `RuleEntity`, `NewRuleEntity`, `RuleConditionEntity`, `RuleActionEntity`, condition fields, operators
- `packages/loot-core/src/server/rules/app.ts` — `addRule`, `updateRule` server implementations (read for correct payload shape)

### Existing Tool Patterns (Read to Match Conventions)

- Existing tools in `packages/sync-server/src/ai/tools/index.ts` — naming, error format, how ToolContext is used
- `packages/desktop-client/src/components/ManageRules.tsx` — `send('rules-get')` usage and return type
- `packages/desktop-client/src/components/rules/RuleEditor.tsx` — `send('rule-add', rule)` and `send('rule-update', rule)` usage

### Requirements

- `.planning/REQUIREMENTS.md` — RULE-01, RULE-02, RULE-03, RULE-04, RULE-PROMPT-01
- `.planning/ROADMAP.md` — Phase 23 success criteria

</canonical_refs>

<specifics>
## Specific Ideas

- **list_rules output format:** For each rule, show:
  - `#<id>` (short id for reference), stage, conditions summary, actions summary
  - Example: `Rule #abc123 [pre]: IF payee contains "AMAZON" → rename to "Amazon"`
- **suggest_rules_for_uncategorized:** The agent should explain each suggestion before calling create_rule — the system prompt enforces this
- **PT-BR examples in system prompt:**
  - "Crie uma rule para categorizar Netflix como Entretenimento"
  - "Quais payees eu tenho sem rule de categorização?"
  - "Edite a rule do Spotify para usar a categoria 'Assinaturas'"
  - "Mostre todas as minhas rules"

</specifics>

<deferred>
## Deferred Ideas

- Condition changes (stage/conditions) in update_rule — RULE-04 spec is actions-only; full rule edit in future phase
- suggest_rules for specific accounts (scoped suggestions) — future enhancement
- Rule dry-run preview (show which existing transactions would be affected) — future enhancement

</deferred>

---

_Phase: 23-rule-management-tools_
_Context gathered: 2026-05-06_
