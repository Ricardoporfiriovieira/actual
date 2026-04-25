### Phase 07: Worker Fix & Budget Data Tools

**Goal:** Replace worker placeholder stubs with real implementations that store a client-supplied budget snapshot in memory and run the LangChain agent against it, delivering a live /ai/query endpoint.

**Plans:** 3 plans

Plans:

- [ ] 07-01-PLAN.md — Define BudgetPayload type and thread budgetData from HTTP endpoint through manager to worker LOAD_BUDGET message
- [ ] 07-02-PLAN.md — Replace worker LOAD_BUDGET and QUERY_AGENT stubs with real in-memory store and agent invocation; replace tools/index.ts context.send() calls with in-memory lookups
- [ ] 07-03-PLAN.md — Update AgentSidebar to fetch 90-day transaction snapshot and include budgetData in /ai/query POST body; human verification of end-to-end flow
