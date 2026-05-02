# Phase 17: Frontend Batch Classification UI — Pattern Map

**Mapped:** 2026-05-02
**Files analyzed:** 5 (new/modified)
**Analogs found:** 5 / 5

---

## File Classification

| New/Modified File                                                             | Role               | Data Flow                          | Closest Analog                                                                         | Match Quality |
| ----------------------------------------------------------------------------- | ------------------ | ---------------------------------- | -------------------------------------------------------------------------------------- | ------------- |
| `packages/desktop-client/src/components/accounts/Header.tsx`                  | component (modify) | request-response                   | self — existing Import/Add/BankSync button patterns                                    | exact         |
| `packages/desktop-client/src/components/modals/ClassifyTransactionsModal.tsx` | component (create) | request-response + CRUD write-back | `src/components/modals/ConfirmTransactionEditModal.tsx` + `MergeUnusedPayeesModal.tsx` | role-match    |
| `packages/desktop-client/src/components/Modals.tsx`                           | registry (modify)  | —                                  | self — existing switch-case modal registration                                         | exact         |
| `packages/desktop-client/src/modals/modalsSlice.ts`                           | state (modify)     | —                                  | self — existing `Modal` discriminated union                                            | exact         |
| `packages/loot-core/src/types/classify.ts`                                    | type (read-only)   | —                                  | already exists; provides `ClassifyPayload`, `ClassifyResult`, `ClassifyResponse`       | reference     |

---

## Pattern Assignments

### `packages/desktop-client/src/components/accounts/Header.tsx` (component, request-response)

**Analog:** `packages/desktop-client/src/components/accounts/Header.tsx` (existing toolbar buttons)

**Imports pattern already in file** (lines 1–51 — no new imports required beyond):

```typescript
// Already imported — reuse these:
import { useServerURL } from '#components/ServerContext';
// Need to add:
import { getActualToken } from '#util/actualToken';
// Already available via parent (Account.tsx):
import { useDispatch } from '#redux';
import { pushModal } from '#modals/modalsSlice';
```

**Existing bare toolbar button pattern** (lines 359–368 — Import button):

```typescript
{account && !account.closed && (
  <Button variant="bare" onPress={onImport}>
    <SvgDownloadThickBottom
      width={13}
      height={13}
      style={{ marginRight: 4 }}
    />{' '}
    <Trans>Import</Trans>
  </Button>
)}
```

**Disabled-state button pattern** (lines 341–357 — BankSync offline button):

```typescript
<Button
  variant="bare"
  onPress={onSync}
  isDisabled={isServerOffline}
>
  <AnimatedRefresh ... animating={...} />
  {isServerOffline ? t('Bank Sync Offline') : t('Bank Sync')}
</Button>
```

**Conditional render guard pattern** (lines 359–368):

```typescript
{account && !account.closed && (
  <Button ...>...</Button>
)}
```

Apply same pattern for `aiOptedIn` guard:

```typescript
{aiOptedIn && account && (
  <Button variant="bare" isDisabled={classifying} onPress={onClassify}
    aria-label={t('Classify with AI')}>
    {classifying ? t('Classifying…') : t('Classify with AI')}
  </Button>
)}
```

**SpaceBetween toolbar row insertion point** (lines 339–574):
Insert the new Classify button inside the `<SpaceBetween gap={10} style={{ marginTop: 12 }}>` block, after the Import button (`{account && !account.closed && ...}`) and before the Add New button (`{!showEmptyMessage && ...}`). This matches the left-to-right: BankSync → Import → **Classify with AI** → Add New → Filter.

**Error message display pattern** — use `theme.errorText` inline below the toolbar, analogous to `saveNameError` (lines 680–682):

```typescript
{saveNameError && (
  <View style={{ color: theme.warningText }}>{saveNameError}</View>
)}
```

For classify error, render a sibling `<View>` with `color: theme.errorText` immediately after the `<SpaceBetween>` block.

**`useServerURL` + token fetch pattern** — from `AISettings.tsx` (lines 16–28):

```typescript
const serverUrl = useServerURL();

await fetch(`${serverUrl}/ai/set-key`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-actual-token': localStorage.getItem('actual-session-token') || '',
  },
  body: JSON.stringify({ provider, key }),
});
```

For Phase 17, use `getActualToken()` instead of `localStorage.getItem` (see AgentSidebar pattern below):

```typescript
import { getActualToken } from '#util/actualToken';
// ...
const token = await getActualToken();
await fetch(`${serverUrl}/ai/classify-transactions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-actual-token': token ?? '',
  },
  body: JSON.stringify(payload),
});
```

**`ai_opt_in` guard + `useServerURL` pattern** — from `AgentSidebar.tsx` (lines 1–38):

```typescript
import { useServerURL } from '#components/ServerContext';
import { getActualToken } from '#util/actualToken';

// Inside component:
const serverUrl = useServerURL();
// useEffect on mount to fetch /ai/opt-in-status or check via getActualToken()
// AgentSidebar uses: if (!isVisible) return null;
// For Header: useState for aiOptedIn, useEffect to GET ${serverUrl}/ai/opt-in
// If fetch errors or returns falsy, aiOptedIn stays false → button not rendered
```

`AgentSidebar.tsx` lines 23–38 show the `if (!isVisible) return null` early-exit pattern. For the Header button, apply the equivalent as a conditional render: `{aiOptedIn && ...}`.

---

### `packages/desktop-client/src/components/modals/ClassifyTransactionsModal.tsx` (component, request-response + CRUD)

**Primary analog:** `packages/desktop-client/src/components/modals/ConfirmTransactionEditModal.tsx`
**Secondary analog:** `packages/desktop-client/src/components/modals/MergeUnusedPayeesModal.tsx`

**Imports pattern** — from `ConfirmTransactionEditModal.tsx` (lines 1–18) and `MergeUnusedPayeesModal.tsx` (lines 1–18):

```typescript
import React, { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Paragraph } from '@actual-app/components/paragraph';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import type {
  ClassifyResponse,
  ClassifyResult,
} from '@actual-app/core/types/classify';
import type {
  CategoryGroupEntity,
  PayeeEntity,
} from '@actual-app/core/types/models';

import { Modal, ModalCloseButton, ModalHeader } from '#components/common/Modal';
import type { Modal as ModalType } from '#modals/modalsSlice';
```

**Props extraction pattern** — from `ConfirmDeleteModal.tsx` (lines 14–18):

```typescript
type ClassifyTransactionsModalProps = Extract<
  ModalType,
  { name: 'classify-transactions' }
>['options'];

export function ClassifyTransactionsModal({
  results,
  payees,
  categoryGroups,
}: ClassifyTransactionsModalProps) {
```

**Modal + ModalHeader + ModalCloseButton composition** — from `ConfirmTransactionEditModal.tsx` (lines 34–45):

```typescript
return (
  <Modal
    name="classify-transactions"
    containerProps={{ style: { width: 'min(600px, 90vw)' } }}
  >
    {({ state }) => (
      <>
        <ModalHeader
          title={t('Review AI Suggestions ({{ n }} transactions)', { n: results.length })}
          rightContent={<ModalCloseButton onPress={() => state.close()} />}
        />
        {/* body */}
        {/* footer */}
      </>
    )}
  </Modal>
);
```

Note: `containerProps={{ style: { width: '30vw' } }}` is the existing precedent from `ConfirmTransactionEditModal.tsx` line 37. For Phase 17 use `width: 'min(600px, 90vw)'` per UI-SPEC.

**Footer layout pattern with left/right buttons** — from `MergeUnusedPayeesModal.tsx` `ModalButtons` (lines 193–219):

```typescript
<ModalButtons style={{ marginTop: 20 }} leftContent={
  <Button onPress={() => state.close()}>
    <Trans>Discard Suggestions</Trans>
  </Button>
}>
  <Button
    variant="primary"
    isDisabled={checkedCount === 0}
    onPress={() => {
      void applyChanges();
      state.close();
    }}
  >
    {t('Apply Selected ({{ n }}/{{ total }})', { n: checkedCount, total: results.length })}
  </Button>
</ModalButtons>
```

`ModalButtons` from `#components/common/Modal` renders `leftContent` on the left and `children` on the right with `flex: 1` spacer between them (Modal.tsx lines 282–296).

**state.close() write-back pattern** — from `ConfirmTransactionEditModal.tsx` (lines 143–155):

```typescript
onPress={() => {
  state.close();
  onConfirm();
}}
```

For Apply Selected:

```typescript
onPress={async () => {
  const changes = {
    updated: [...checkedIds].map(id => {
      const r = results.find(x => x.transactionId === id);
      return { id, category: r?.categoryId ?? undefined };
    }),
  };
  await send('transactions-batch-update', changes);
  state.close();
}}
```

**`send('transactions-batch-update')` write-back** — from `Account.tsx` (line 984):

```typescript
await send('transactions-batch-update', changes);
// where changes = { updated: [{ id, category }] }
```

**Checkbox state management pattern** — from `MergeUnusedPayeesModal.tsx` (lines 36, 183–191):

```typescript
const [shouldCreateRule, setShouldCreateRule] = useState(true);
// ...
<input
  type="checkbox"
  checked={shouldCreateRule}
  onChange={e => setShouldCreateRule(e.target.checked)}
/>
```

For Phase 17, use `Set<string>` for multi-row selection:

```typescript
const [checkedIds, setCheckedIds] = useState<Set<string>>(
  () => new Set(results.map(r => r.transactionId)),
);
const checkedCount = checkedIds.size;
```

**Scrollable body pattern** — from `MergeUnusedPayeesModal.tsx` (lines 133–140):

```typescript
<ul
  style={{
    margin: 0,
    marginTop: 10,
    maxHeight: 140,
    overflow: 'auto',
  }}
>
```

For Phase 17 table body, use `maxHeight: '60vh', overflowY: 'auto'` on the scroll container.

**Table styling tokens** — from `SelectLinkedAccountsModal.tsx` imports (line 33):

```typescript
import { Cell, Field, Row, Table, TableHeader } from '#components/table';
```

Per UI-SPEC, do NOT use the `<Table>` component. Use plain `<table>` HTML with:

- `theme.tableHeaderBackground` / `theme.tableHeaderText` for header row
- `theme.tableBackground` for data rows
- `1px solid ${theme.tableBorder}` for `borderBottom` on each row
- `styles.tnum` (`fontFeatureSettings: '"tnum", "ss01", "ss04"'`) for amount column

---

### `packages/desktop-client/src/components/Modals.tsx` (registry, modify)

**Analog:** `packages/desktop-client/src/components/Modals.tsx` (existing switch-case pattern)

**Import registration pattern** (lines 14–86 — any single existing import):

```typescript
import { ConfirmDeleteModal } from './modals/ConfirmDeleteModal';
// Add:
import { ClassifyTransactionsModal } from './modals/ClassifyTransactionsModal';
```

**Switch-case registration pattern** (lines 156–158 — `confirm-delete` case):

```typescript
case 'confirm-delete':
  return <ConfirmDeleteModal key={key} {...modal.options} />;
```

Add before the `default` case:

```typescript
case 'classify-transactions':
  return <ClassifyTransactionsModal key={key} {...modal.options} />;
```

---

### `packages/desktop-client/src/modals/modalsSlice.ts` (state, modify)

**Analog:** `packages/desktop-client/src/modals/modalsSlice.ts` (existing `Modal` union)

**Discriminated union extension pattern** — add a new member to the `Modal` type (lines 609–621 show last entries):

```typescript
| {
    name: 'classify-transactions';
    options: {
      results: import('@actual-app/core/types/classify').ClassifyResult[];
      payees: import('@actual-app/core/types/models').PayeeEntity[];
      categoryGroups: import('@actual-app/core/types/models').CategoryGroupEntity[];
    };
  }
```

Insert this before the closing `;` of the `Modal` type union (after the last `| { name: 'category-automations-unmigrate'; ... }` member, line 621).

**`pushModal` call pattern** — from `Account.tsx` (lines 596–611):

```typescript
dispatch(
  pushModal({
    modal: {
      name: 'classify-transactions',
      options: {
        results: classifyResponse.results,
        payees,
        categoryGroups,
      },
    },
  }),
);
```

---

## Shared Patterns

### useServerURL + getActualToken fetch

**Source:** `packages/desktop-client/src/components/sidebar/AgentSidebar.tsx` lines 33, 117–130 and `packages/desktop-client/src/components/AIOnboarding.tsx` lines 10–11, 21–31
**Apply to:** Header.tsx (Classify button click handler), and the opt-in status check useEffect

```typescript
import { useServerURL } from '#components/ServerContext';
import { getActualToken } from '#util/actualToken';

const serverUrl = useServerURL();
// ...
const token = await getActualToken();
const response = await fetch(`${serverUrl}/ai/classify-transactions`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'x-actual-token': token ?? '',
  },
  body: JSON.stringify(payload),
});
```

### Modal + ModalHeader + ModalCloseButton composition

**Source:** `packages/desktop-client/src/components/modals/ConfirmTransactionEditModal.tsx` lines 34–45 and `packages/desktop-client/src/components/modals/ConfirmDeleteModal.tsx` lines 32–38
**Apply to:** `ClassifyTransactionsModal.tsx`

```typescript
import { Modal, ModalCloseButton, ModalHeader } from '#components/common/Modal';
// ...
<Modal name="classify-transactions" containerProps={{ style: { width: 'min(600px, 90vw)' } }}>
  {({ state }) => (
    <>
      <ModalHeader
        title={t('...')}
        rightContent={<ModalCloseButton onPress={() => state.close()} />}
      />
      {/* body */}
    </>
  )}
</Modal>
```

### ModalButtons footer (left/right layout)

**Source:** `packages/desktop-client/src/components/common/Modal.tsx` lines 262–296
**Apply to:** `ClassifyTransactionsModal.tsx` footer

```typescript
import { Modal, ModalButtons, ModalCloseButton, ModalHeader } from '#components/common/Modal';
// ...
<ModalButtons leftContent={<Button onPress={() => state.close()}>...</Button>}>
  <Button variant="primary" isDisabled={checkedCount === 0} onPress={...}>
    {t('Apply Selected ({{ n }}/{{ total }})', { n: checkedCount, total: results.length })}
  </Button>
</ModalButtons>
```

### transactions-batch-update write-back

**Source:** `packages/desktop-client/src/components/accounts/Account.tsx` line 984
**Apply to:** `ClassifyTransactionsModal.tsx` Apply Selected handler

```typescript
import { send } from '@actual-app/core/platform/client/connection';
// ...
await send('transactions-batch-update', {
  updated: checkedChanges, // [{ id: string, category: string }]
});
```

### useDispatch + pushModal

**Source:** `packages/desktop-client/src/components/accounts/Account.tsx` lines 70–74, 596–611
**Apply to:** Header.tsx — after POST response arrives

```typescript
import { pushModal } from '#modals/modalsSlice';
import { useDispatch } from '#redux';
// inside component:
const dispatch = useDispatch();
// in classify handler:
dispatch(pushModal({ modal: { name: 'classify-transactions', options: { ... } } }));
```

### i18n — t() for all user-visible strings

**Source:** `packages/desktop-client/src/components/accounts/Header.tsx` line 191 and all modal files
**Apply to:** All new strings in Header.tsx and ClassifyTransactionsModal.tsx

```typescript
import { Trans, useTranslation } from 'react-i18next';
const { t } = useTranslation();
// Static strings: <Trans>Classify with AI</Trans>
// Dynamic strings: t('Classifying {{ current }}/{{ total }}…', { current: n, total: total })
```

---

## No Analog Found

No files are without an analog for this phase. All five files have direct matches in the codebase.

---

## Metadata

**Analog search scope:** `packages/desktop-client/src/components/accounts/`, `packages/desktop-client/src/components/modals/`, `packages/desktop-client/src/components/common/`, `packages/desktop-client/src/modals/`, `packages/desktop-client/src/components/sidebar/`, `packages/loot-core/src/types/`
**Files scanned:** 11
**Pattern extraction date:** 2026-05-02
