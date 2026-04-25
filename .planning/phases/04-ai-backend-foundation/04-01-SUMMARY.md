---
phase: 04-ai-backend-foundation
plan: 01
subsystem: sync-server
tags: [security, ai, secrets]
requirements: [SEC-01]
tech_stack: [node-crypto, argon2, aes-256-gcm]
key_files:
  - packages/sync-server/src/util/crypto.ts
  - packages/sync-server/src/services/secrets-service.js
  - packages/sync-server/src/secrets.test.js
---

# Phase 4 Plan 1: AI Backend Foundation Summary

Established the security foundation for AI API keys by implementing AES-256-GCM encryption and migrating the secrets service to be asynchronous to support secure key derivation and storage.

## Key Changes

### Infrastructure

- **AES-256-GCM Encryption**: Implemented a robust encryption utility in `packages/sync-server/src/util/crypto.ts` using `node:crypto`.
- **Argon2 Key Derivation**: Integrated `argon2` for secure key derivation from the server master key.
- **AI Backend Dependencies**: Added `langchain`, `@langchain/google-genai`, `@langchain/anthropic`, `zod`, `redactum`, and `argon2` to `sync-server`.

### Secrets Management

- **Async Secrets Service**: Refactored `secretsService` in `packages/sync-server/src/services/secrets-service.js` to be fully asynchronous.
- **Transparent Encryption**: AI API keys (`ai_gemini_api_key`, `ai_claude_api_key`) are now automatically encrypted before storage and decrypted upon retrieval.
- **Migration of Callers**: Updated all bank-sync providers (GoCardless, Pluggy AI, SimpleFIN) to support the new asynchronous secrets API.
- **Updated Tests**: Fixed and expanded `packages/sync-server/src/secrets.test.js` to verify both standard and encrypted secret operations.

## Deviations from Plan

- **Async Migration**: The plan didn't explicitly detail the extensive migration of all bank-sync providers to `await` secrets, but this was required by Rule 3 (Auto-fix blocking issues) as making the secrets service async broke synchronous callers.

## Verification Results

### Automated Tests

- `yarn workspace @actual-app/sync-server test`: Passed (387 tests).
- `yarn workspace @actual-app/sync-server vitest run src/secrets.test.js`: Passed (9 tests), confirming encryption/decryption works as expected.

## Self-Check: PASSED

- [x] AI keys are encrypted in `secretsService`.
- [x] `crypto.ts` provides AES-256-GCM.
- [x] All bank-sync providers updated to `await secretsService.get`.
- [x] Dependencies installed.
