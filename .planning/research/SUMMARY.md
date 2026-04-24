# Research Summary: Pluggy.ai Deduplication

**Domain:** Financial Bank Sync (Brazil Open Finance)
**Researched:** 2024-04-23
**Overall confidence:** HIGH

## Executive Summary

The primary cause of transaction duplication in the Pluggy.ai integration is **identifier instability** during the lifecycle of a transaction. In the Brazilian Open Finance ecosystem, many institutions issue a temporary `transactionId` when a transaction is "Pending" (e.g., credit card authorization) and change it to a permanent one once "Cleared" (Settled).

Existing logic in Actual Budget relies heavily on `imported_id` (derived from `transactionId`) as the primary deduplication key. When this ID changes, the 3-pass fuzzy matcher attempts to reconcile by amount and date, but often fails due to date shifts (1-3 days for settlement) or identical amounts occurring on the same day.

To solve this, we must transition from a single-key approach to a **multi-layered fingerprinting strategy** that prioritizes stable identifiers like the Pix `endToEndId` and bank-internal NSUs (Reference Numbers).

## Key Findings

**Stack:** No new infrastructure required. Better use of existing SQLite `imported_id` and `raw_synced_data` columns is sufficient.
**Architecture:** Recommended "Stable ID Resolver" pattern to normalize Pluggy data before it hits the generic reconciliation engine.
**Critical pitfall:** **Pix transaction collision.** Many transfers (Pix) have identical amounts and generic descriptions. Relying on fuzzy matching for these without using the `endToEndId` (NSU) will cause high error rates.

## Implications for Roadmap

Based on research, suggested phase structure:

1. **Instrumentation & Diagnostics** - Essential to verify which banks change IDs and which don't.
   - Addresses: Lack of root-cause data.
   - Avoids: Guessing at ID stability patterns.

2. **Harden ID Derivation** - Implement composite keys (Amount + Date + NSU/E2EID).
   - Addresses: `transactionId` instability.
   - Avoids: Duplication during Pending -> Cleared transitions.

3. **Fuzzy Matcher Tuning** - Refine the 3-pass engine to be more sensitive to Brazilian payee strings.
   - Addresses: Manual entry matching.

**Phase ordering rationale:**
- Diagnostics must come first to prove the hypothesis of ID instability per bank.
- ID hardening is the highest ROI fix with the lowest risk of false positives.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Tech stack is stable and well-understood. |
| Features | HIGH | Table stakes for financial apps are well-documented (YNAB/Mint). |
| Architecture | MEDIUM | Requires careful implementation to avoid breaking other providers. |
| Pitfalls | HIGH | Common issues in Open Finance BR are well-known in the fintech community. |

## Gaps to Address

- **Bank-Specific Edge Cases:** We don't yet know if Itaú vs Nubank uses different fields for the "stable" ID. Instrumentation will solve this.
- **Payee Regex:** A library of common Brazilian bank description patterns would be beneficial but isn't strictly necessary for v1.
