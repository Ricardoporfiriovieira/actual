# Phase 04: AI Backend Foundation - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-04-25
**Phase:** 04-ai-backend-foundation
**Areas discussed:** Data Access Architecture, Tool Layer Scope, Multi-tenant Budget Management, AI Context & History, Privacy Opt-in, Auth Strategy, Error Handling

---

## Data Access Architecture

| Option                    | Description                                            | Selected |
| ------------------------- | ------------------------------------------------------ | -------- |
| Bundle @actual-app/core   | Reuses business logic & AQL; requires polyfills.       | ✓        |
| IPC Subprocess            | High isolation, high IPC complexity.                   |          |
| Direct SQLite (Low-level) | Fastest but requires re-implementing encryption/logic. |          |

**User's choice:** Bundle @actual-app/core

---

## Tool Layer Scope

| Option               | Description                                  | Selected |
| -------------------- | -------------------------------------------- | -------- |
| High-level APIs only | Safe, audited, maps to business functions.   | ✓        |
| Hybrid (APIs + AQL)  | Business APIs for changes, AQL for analysis. |          |
| Raw AQL generation   | Maximum power, harder to secure.             |          |

**User's choice:** High-level APIs only

---

## Multi-tenant Budget Management

| Option               | Description                                     | Selected |
| -------------------- | ----------------------------------------------- | -------- |
| On-demand Loading    | Load/unload budget for each request. Scalable.  | ✓        |
| Stateful Worker Pool | Keep workers alive for active sessions. Faster. |          |

**User's choice:** On-demand Loading

---

## AI Context & History

| Option                  | Description                                     | Selected |
| ----------------------- | ----------------------------------------------- | -------- |
| Server-side Persistence | Stored in server DB. Syncs across devices.      | ✓        |
| Client-side Persistence | Client sends full history. Zero server storage. |          |

**User's choice:** Server-side Persistence

---

## Privacy Opt-in

| Option                  | Description                                      | Selected |
| ----------------------- | ------------------------------------------------ | -------- |
| Global Opt-in           | User enables AI once in settings.                | ✓        |
| Per-conversation Opt-in | Prompt user before sending data in each session. |          |

**User's choice:** Global Opt-in

---

## Auth Strategy

| Option                | Description                                            | Selected |
| --------------------- | ------------------------------------------------------ | -------- |
| Reuse Session Cookies | Use the same session cookie as the standard sync API.  | ✓        |
| Dedicated AI Tokens   | Issue short-lived JWTs specifically for the AI worker. |          |

**User's choice:** Reuse Session Cookies

---

## Error Handling

| Option                     | Description                                            | Selected |
| -------------------------- | ------------------------------------------------------ | -------- |
| Fail Soft (User Error)     | Return a polite error JSON to the UI.                  |          |
| Self-Correction (Internal) | Retry with corrected system prompt instruction.        |          |
| Hybrid with 1 retry limit  | Attempt internal self-correction once, then fail soft. | ✓        |

**User's choice:** Hybrid with 1 retry limit

---

## Claude's Discretion

- Technical implementation of Node.js polyfills for `loot-core`.
- Specific database schema for `ai_history.sqlite`.

## Deferred Ideas

- Frontend components and specific UI states.
- Advanced AI capabilities (Phase 5).
