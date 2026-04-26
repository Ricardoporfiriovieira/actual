---
status: partial
phase: 10-language-localization
source: [10-VERIFICATION.md]
started: 2026-04-25T23:55:00Z
updated: 2026-04-25T23:55:00Z
---

## Current Test

[awaiting human testing]

## Tests

### 1. PT-BR Sidebar Rendering

expected: In Settings > Language, select "Português (Brasil)". Reload the app. Open the AI Agent sidebar. All labels appear in Portuguese — header shows "Agente IA", send button shows "Enviar", placeholder reads "Pergunte qualquer coisa sobre seu orçamento...", sender labels show "Você" and "IA".
result: [pending]

### 2. Language-Aware Agent Replies

expected: With language set to pt-BR, type a Portuguese question (e.g. "Qual é o meu saldo disponível?"). Agent replies in Portuguese. Type an English question — agent replies in English.
result: [pending]

### 3. Language Persistence Across Reload

expected: Set language to pt-BR, reload the page (F5), confirm the language is still pt-BR without re-selecting. Sidebar labels remain in Portuguese.
result: [pending]

## Summary

total: 3
passed: 0
issues: 0
pending: 3
skipped: 0
blocked: 0

## Gaps
