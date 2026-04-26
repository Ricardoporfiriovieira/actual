# Research: AI Integration UI & Safety

## Overview

Integration of AI Agent into the Actual Budget frontend with a persistent sidebar, search integration, and a 3-level safety confirmation model.

## Scope

- Persistent Sidebar: React component for Agent chat interface.
- Global Search Integration: Cmd+K / Ctrl+K integration to invoke the AI sidebar.
- Safety Levels:
  - Level 1: Suggestions (read-only, user-selected).
  - Level 2: Quick Confirmation (small action, e.g., rename account).
  - Level 3: Strict Confirmation (large action, e.g., delete transactions, bulk updates).

## Tech Stack

- Frontend: Existing React/Redux-toolkit codebase (Actual Budget).
- Sidebar: Overlay/drawer component integrated into main app layout.
- Search: Integration with existing command palette (if available).
- State: Redux or React Context for AI conversation state and action queue.

## Decisions

- D-01: Persistent sidebar will be implemented as a React side-drawer component.
- D-02: Safety levels will be enforced via a middleware/interceptor pattern in the agent action handler.
- D-03: UI will use existing design tokens from `component-library`.

## Architecture Responsibility

- UI Sidebar: `packages/desktop-client/src/components/AI/AISidebar.tsx`.
- Safety Model: `packages/loot-core/src/platform/ai/safety.ts`.
- Search Hook: `packages/desktop-client/src/hooks/useGlobalSearch.ts`.
