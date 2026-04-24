# Feature Landscape: Bank Sync Deduplication

**Domain:** Financial Transaction Systems
**Researched:** 2025-05-14

## Table Stakes

Features users expect. Missing = product feels broken.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Zero-Duplicate Import** | Re-syncing the same date range should never create new entries. | Medium | Requires stable `imported_id`. |
| **Pending-to-Posted Link** | When a transaction clears, it should update the pending record, not create a new one. | High | Critical for preserving user categories/notes. |
| **Stable ID Derivation** | Automatically choosing the best ID from Pluggy (internal vs provider). | Medium | Core of the fix. |

## Differentiators

Features that set the implementation apart.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **PIX-Aware Dedup** | Using `endToEndId` specifically for Brazilian PIX transactions. | Low | High impact for Brazilian users. |
| **Content-Fingerprinting** | Fallback dedup for banks that don't provide any stable ID. | Medium | Robustness against "low quality" bank APIs. |

## Anti-Features

Features to explicitly NOT build.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Auto-Merge Ambiguity** | Automatically merging transactions that "look similar" but have different amounts. | Risky; can hide real data. | Flag for manual review or leave as separate. |
| **UI-Driven Dedup** | Forcing the user to manually dedup every sync. | High friction. | Automate via robust identity resolution. |

## Feature Dependencies

```
Stable ID Derivation → Zero-Duplicate Import
Pending-to-Posted Link → Zero-Duplicate Import
```

## MVP Recommendation

Prioritize:
1. **Stable ID Derivation** (Pluggy-specific logic).
2. **Zero-Duplicate Import** (Exact match on hardened IDs).
3. **PIX-Aware Dedup** (High value for target market).

Defer: **Pending-to-Posted Link** (Complex fuzzy matching; can be handled as a second iteration if initial dedup is solid).

## Sources

- [Pluggy.ai API Reference](https://docs.pluggy.ai)
- [Actual Budget `PROJECT.md`](/.planning/PROJECT.md)
