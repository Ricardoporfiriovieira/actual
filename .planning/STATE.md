# Project State: Actual Budget Enhancements

## Project Reference

**Core Value:** Continuous improvement of Actual Budget through targeted features and integrations.
**Current Focus:** v1.2 AI Chat — Working End-to-End.

## Current Position

**Phase:** Not started (defining requirements)
**Plan:** —
**Status:** Defining requirements
**Last activity:** 2026-04-25 — Milestone v1.2 started

[░░░░░░░░░░░░░░░░░░░░] 0% (Milestone v1.2)

## Performance Metrics

- **Requirement Coverage:** TBD
- **Phase Progress:** 0 phases complete
- **Plan Completion:** 0 plans

## Accumulated Context

### Key Decisions

- **Backend Orchestration:** AI logic runs on `sync-server` to protect API keys.
- **LangChain:** Chosen for tool calling and multi-step reasoning.
- **JSON-only Output:** Agent output is restricted to structured JSON for safety.
- **Worker initialization:** `AIWorkerManager` must complete `LOAD_BUDGET` before accepting `QUERY_AGENT` calls — root cause under investigation.

### Todos & Blockers

- [ ] Fix AIWorkerManager LOAD_BUDGET initialization sequence <!-- id: 0 -->
- [ ] Wire end-to-end chat flow (sidebar → backend → agent → UI) <!-- id: 1 -->
- [ ] Connect LangChain tools to real budget data <!-- id: 2 -->

## Session Continuity

**Last Action:** Milestone v1.2 started. Requirements being defined.
**Next Step:** Define requirements and create roadmap.
