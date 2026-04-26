# 07-insights-automation

## Goals

Build the insights and automation engine on top of the established AI Backend (Phase 4) and UI Sidebar (Phase 6).

## Decisions

- D-07-01: Insights generation will run asynchronously as background jobs.
- D-07-02: Automation rules will follow the existing Rule structure in `loot-core`.
- D-07-03: User must explicitly approve all automation rule suggestions before they are applied.

## Research

- Use LLM to analyze monthly transaction patterns.
- Automation contract: Suggestions should provide the logic (e.g., `if merchant matches X, apply category Y`) to be serialized and executed by the existing rule engine.
