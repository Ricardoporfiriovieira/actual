import { useState } from 'react';
import { Trans, useTranslation } from 'react-i18next';

import { Button } from '@actual-app/components/button';
import { Paragraph } from '@actual-app/components/paragraph';
import { styles } from '@actual-app/components/styles';
import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import { integerToCurrency } from '@actual-app/core/shared/util';
import type { TransactionEntity } from '@actual-app/core/types/models';

import {
  Modal,
  ModalButtons,
  ModalCloseButton,
  ModalHeader,
} from '#components/common/Modal';
import type { Modal as ModalType } from '#modals/modalsSlice';

type ClassifyTransactionsModalProps = Extract<
  ModalType,
  { name: 'classify-transactions' }
>['options'];

export function ClassifyTransactionsModal({
  results,
  payees,
  categoryGroups: _categoryGroups,
  transactions,
}: ClassifyTransactionsModalProps) {
  const { t } = useTranslation();

  // All rows pre-checked per D-05 (confirm-all with deselect)
  const [checkedIds, setCheckedIds] = useState<Set<string>>(
    () => new Set(results.map(r => r.transactionId)),
  );
  const checkedCount = checkedIds.size;
  const totalCount = results.length;
  const allChecked = checkedCount === totalCount;

  const toggleRow = (id: string) => {
    setCheckedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (allChecked) {
      setCheckedIds(new Set());
    } else {
      setCheckedIds(new Set(results.map(r => r.transactionId)));
    }
  };

  // Build lookup maps for payee name and transaction data
  const payeeById: Record<string, string> = {};
  for (const p of payees) {
    payeeById[p.id] = p.name;
  }

  const txById: Record<string, TransactionEntity> = {};
  for (const tx of transactions) {
    txById[tx.id] = tx;
  }

  return (
    <Modal
      name="classify-transactions"
      containerProps={{ style: { width: 'min(600px, 90vw)' } }}
    >
      {({ state }) => (
        <>
          <ModalHeader
            title={t('Review AI Suggestions ({{ n }} transactions)', {
              n: totalCount,
            })}
            rightContent={<ModalCloseButton onPress={() => state.close()} />}
          />

          {totalCount === 0 ? (
            // Empty state
            <View style={{ padding: 16 }}>
              <Paragraph>
                <Trans>
                  No suggestions returned. All eligible transactions may already
                  be categorized.
                </Trans>
              </Paragraph>
            </View>
          ) : (
            // Review table
            <View
              style={{
                maxHeight: '60vh',
                overflowY: 'auto',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr
                    style={{
                      backgroundColor: theme.tableHeaderBackground,
                      color: theme.tableHeaderText,
                      textAlign: 'left',
                    }}
                  >
                    <th
                      style={{
                        width: 40,
                        padding: '8px 16px',
                        fontWeight: 700,
                        ...styles.smallText,
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={allChecked}
                        onChange={toggleAll}
                        aria-label={t('Select all suggestions')}
                      />
                    </th>
                    <th
                      style={{
                        padding: '8px 16px',
                        fontWeight: 700,
                        ...styles.smallText,
                      }}
                    >
                      <Trans>Payee</Trans>
                    </th>
                    <th
                      style={{
                        padding: '8px 16px',
                        fontWeight: 700,
                        textAlign: 'right',
                        ...styles.smallText,
                      }}
                    >
                      <Trans>Amount</Trans>
                    </th>
                    <th
                      style={{
                        padding: '8px 16px',
                        fontWeight: 700,
                        ...styles.smallText,
                      }}
                    >
                      <Trans>Suggested Category</Trans>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {results.map(result => {
                    const isChecked = checkedIds.has(result.transactionId);

                    // Resolve category display name
                    const categoryDisplay =
                      result.type === 'existing'
                        ? result.categoryName
                        : result.suggestedCategoryName;

                    // Resolve transaction data from the transactions array
                    const tx = txById[result.transactionId];

                    // Resolve payee name: payee id → name, fallback to imported_payee, then em-dash
                    const payeeName =
                      payeeById[tx?.payee ?? ''] ?? tx?.imported_payee ?? '—';

                    // Resolve amount using integerToCurrency
                    const amountDisplay = integerToCurrency(tx?.amount ?? 0);

                    return (
                      <tr
                        key={result.transactionId}
                        style={{
                          backgroundColor: theme.tableBackground,
                          borderBottom: `1px solid ${theme.tableBorder}`,
                        }}
                      >
                        <td style={{ width: 40, padding: '8px 16px' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleRow(result.transactionId)}
                            aria-label={t('Select {{ payee }}', {
                              payee: payeeName,
                            })}
                          />
                        </td>
                        <td
                          style={{ padding: '8px 16px', ...styles.smallText }}
                        >
                          {payeeName}
                        </td>
                        <td
                          style={{
                            padding: '8px 16px',
                            textAlign: 'right',
                            ...styles.smallText,
                            ...styles.tnum,
                          }}
                        >
                          {amountDisplay}
                        </td>
                        <td
                          style={{ padding: '8px 16px', ...styles.smallText }}
                        >
                          {categoryDisplay}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </View>
          )}

          {totalCount === 0 ? (
            <ModalButtons>
              <Button variant="normal" onPress={() => state.close()}>
                <Trans>Close Review</Trans>
              </Button>
            </ModalButtons>
          ) : (
            <ModalButtons
              leftContent={
                <Button variant="normal" onPress={() => state.close()}>
                  <Trans>Discard Suggestions</Trans>
                </Button>
              }
            >
              <Button
                variant="primary"
                isDisabled={checkedCount === 0}
                onPress={async () => {
                  const updated = [...checkedIds]
                    .map(id => {
                      const r = results.find(x => x.transactionId === id);
                      if (!r || r.type !== 'existing') return null;
                      return { id, category: r.categoryId };
                    })
                    .filter(
                      (x): x is { id: string; category: string } => x !== null,
                    );

                  if (updated.length > 0) {
                    await send('transactions-batch-update', { updated });
                  }
                  state.close();
                }}
              >
                {t('Apply Selected ({{ n }}/{{ total }})', {
                  n: checkedCount,
                  total: totalCount,
                })}
              </Button>
            </ModalButtons>
          )}
        </>
      )}
    </Modal>
  );
}
