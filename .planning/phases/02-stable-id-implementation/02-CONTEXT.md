# Phase 2 Context: Stable ID Implementation

## Goal
Implement a multi-layered ID resolver that prioritizes stable identifiers (Pix `endToEndId`, NSU) and normalizes Brazilian transaction metadata to prevent duplicates caused by identifier instability.

## Decisions

### D-01: Multi-layered ID Resolution
We will implement a resolver that evaluates identifiers in the following priority order:
1. **Pix `endToEndId`**: Immutable 32-char ID for Pix transfers.
2. **NSU/Reference Number**: Bank-issued transaction reference.
3. **Provider-Specific Source ID**: `providerId` if available and not a UUID.
4. **Synthetic ID (Composite)**: `date + amount + descriptionRaw`.

### D-02: Use `descriptionRaw` for Synthetic IDs
To avoid instability caused by AI-cleaned descriptions or merchant name improvements, we will exclusively use the raw bank description for generating synthetic IDs (D-02).

### D-03: Brazilian Metadata Normalization
Common prefixes (e.g., "PIX - ", "COMPRA NO DEBITO - ", "PAGAMENTO DE BOLETO - ") will be stripped from the `payee_name` during import. This improves fuzzy matching and provides a cleaner UI for the user.

### D-04: Resolver Isolation
The Pluggy-specific logic will be encapsulated in `packages/loot-core/src/server/accounts/pluggy-id-resolver.ts` to prevent regressions in GoCardless or SimpleFin integrations.

## Implementation Details

### ID Construction
The synthetic ID will be a SHA-256 hash of:
- Normalized date (YYYY-MM-DD)
- Amount in cents
- Trimmed `descriptionRaw`

### Normalization Patterns
Initial patterns to strip:
- `^PIX\s+-\s+`
- `^COMPRA\s+`
- `^PAGTO\s+`
- `^TRANSFERENCIA\s+`
- (More to be added during implementation)

## Success Criteria
- [ ] Pix transactions have the same `imported_id` across syncs even if Pluggy's `id` changes.
- [ ] Payee names are cleaner (no "PIX - " prefix).
- [ ] Re-syncing does not create duplicates for stable-ID-matched transactions.
- [ ] Zero impact on non-Pluggy sync sources.
