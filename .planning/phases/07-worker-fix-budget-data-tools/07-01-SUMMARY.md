# Phase 07 Plan 01 Summary: BudgetPayload Definition & Threading

## Overview

- Defined `BudgetPayload` contract in `ai/worker.ts` using `TransactionEntity`, `AccountEntity`, and `CategoryEntity` from `@actual-app/core`.
- Updated `WorkerMessage` variant `LOAD_BUDGET` to carry the new payload.
- Threaded `budgetData` from `app-ai.ts` POST `/query` endpoint through `AIWorkerManager.runQuery` to the worker process.

## Changes

- **packages/sync-server/src/ai/worker.ts**:
  - Imported model types and added `BudgetPayload` type definition.
  - Updated `WorkerMessage` union: `LOAD_BUDGET` now has `data: BudgetPayload`.
- **packages/sync-server/src/ai/manager.ts**:
  - Updated `RunQueryOptions` to accept `budgetData`.
  - Updated `runQuery` and `runWithTimeout` signatures to handle `budgetData` parameter.
  - Updated worker initialization message to pass `data: budgetData`.
- **packages/sync-server/src/app-ai.ts**:
  - Imported `BudgetPayload`.
  - Updated `/query` POST handler to deserialize `budgetData` from body.
  - Implemented Array validation check for `transactions`, `accounts`, and `categories`.
  - Passed `budgetData` to `runQuery` with an empty default for backward compatibility.

## Deviations

- None.

## Metrics

- Duration: 15 minutes
- Tasks: 2
- Files Modified: 3

## Verification

- `yarn typecheck` completed successfully.
- Linting passed.
- Logic verified via `grep`.

## Decisions

- Used `Array.isArray` validation in `app-ai.ts` to ensure the integrity of the data payload before processing.
- Used default empty object `{ transactions: [], accounts: [], categories: [] }` in `manager.ts` and `app-ai.ts` for backward compatibility.
