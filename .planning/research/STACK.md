# Technology Stack

**Project:** Pluggy.ai Deduplication
**Researched:** 2025-05-14

## Recommended Stack

### Core Logic
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| TypeScript | ^5.0.0 | Business Logic | Primary language of Actual Budget. |
| Node.js Crypto | Built-in | Fingerprinting | Used for generating stable SHA-256 hashes for content-based deduplication. |

### Persistence
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| SQLite | 3.x | Data Store | Local storage for transactions; already used by Actual. |
| better-sqlite3 | ^9.0.0 | DB Driver | Performant driver used in Actual's server-side logic. |

### Testing
| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| Vitest | ^1.0.0 | Unit Testing | Fast testing framework already configured in the repo. |

## Supporting Libraries
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| date-fns | ^2.x | Date Manipulation | Used for sliding window calculations (±7 days). |

## Installation

```bash
# No new packages required.
# Ensure dev dependencies for testing are present:
npm install -D vitest
```

## Sources

- [Actual Budget `package.json`](/home/morpheus/actual/package.json)
- [Node.js Documentation (Crypto)](https://nodejs.org/api/crypto.html)
