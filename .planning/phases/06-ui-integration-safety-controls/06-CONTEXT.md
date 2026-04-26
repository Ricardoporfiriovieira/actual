# Phase 06: UI Integration & Safety Controls

## Scope

- Persistent AI Agent Sidebar
- AI Agent integration into Global Search
- Safety Confirmation UI (L1, L2, L3)

## UI Contracts

- `SidebarComponent`: Props `(agentState: AgentState, onToggle: () => void)`
- `SearchIntegration`: Hooks into `global-search` event bus
- `SafetyModal`: Props `(level: 'L1'|'L2'|'L3', action: string, onConfirm: () => void, onCancel: () => void)`

## Safety Model Definitions

- L1: Information retrieval (no confirm required)
- L2: UI state modification (requires explicit confirmation)
- L3: External service / destructive action (requires multi-factor confirmation)
