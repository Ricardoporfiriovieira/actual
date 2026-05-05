import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import { q } from '@actual-app/core/shared/query';
import type { PendingAction } from '@actual-app/core/types/ai-actions';
import type { AccountEntity } from '@actual-app/core/types/models/account';
import type { CategoryEntity } from '@actual-app/core/types/models/category';
import type { RuleEntity } from '@actual-app/core/types/models/rule';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';
import { css } from '@emotion/css';

import { AIOnboarding } from '#components/AIOnboarding';
import { useServerURL } from '#components/ServerContext';
import { useSelector } from '#redux';
import { getActualToken } from '#util/actualToken';

type AgentSidebarProps = {
  isVisible: boolean;
  onToggle: () => void;
};

export function AgentSidebar({
  isVisible,
  onToggle: _onToggle,
}: AgentSidebarProps) {
  const { t } = useTranslation();
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<
    { role: 'user' | 'assistant'; content: string }[]
  >([]);
  const [isFetching, setIsFetching] = useState(false);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [isConfirming, setIsConfirming] = useState(false);
  const [fetchedRules, setFetchedRules] = useState<RuleEntity[]>([]);
  const serverUrl = useServerURL();
  const budgetId = useSelector(
    (state: { prefs: { local: { id?: string } } }) => state.prefs.local.id,
  );

  if (!isVisible) return null;

  const handleSend = async () => {
    if (!input.trim() || isFetching) return;
    setPendingActions([]);   // Clear previous batch before each new query

    if (!budgetId) {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: t('Please open a budget first.') },
      ]);
      return;
    }

    const userMessage = input;
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setIsFetching(true);

    try {
      // Fetch budget data from the in-browser SQLite (the only source of truth).
      // The server only has CRDT messages and cannot read budget data directly.
      // We fetch ALL transactions (no date cutoff) so balances can be computed accurately.
      const [transactionResult, accounts, categoryData, payeeData, rulesData] =
        await Promise.all([
          send(
            'query',
            q('transactions')
              .filter({ tombstone: false })
              .select('*')
              .serialize(),
          ) as Promise<{ data: TransactionEntity[] }>,
          send('accounts-get') as unknown as Promise<AccountEntity[]>,
          send('get-categories') as Promise<{ list: CategoryEntity[] }>,
          send('payees-get') as unknown as Promise<any[]>,
          send('rules-get') as unknown as Promise<RuleEntity[]>, // ADD — RULE-DATA-01
        ]);

      // Pre-compute account balances in the frontend.
      // This mirrors how the sidebar calculates them:
      //   q('transactions').filter({ account: id }).options({ splits: 'none' }).calculate({ $sum: '$amount' })
      // We compute it from the transaction data we already fetched.
      const accountBalances: Record<string, number> = {};
      for (const account of accounts) {
        accountBalances[account.id] = 0;
      }
      for (const txn of transactionResult.data) {
        const acctId = txn.account;
        if (acctId && acctId in accountBalances) {
          accountBalances[acctId] += txn.amount ?? 0;
        }
      }

      const categoryMap = Object.fromEntries(
        (categoryData.list || []).map((c: any) => [c.id, c.name]),
      );
      const payeeMap = Object.fromEntries(
        (payeeData || []).map((p: any) => [p.id, p.name]),
      );

      const enrichedTransactions = (transactionResult.data || []).map(
        (t: any) => ({
          ...t,
          payee_name: payeeMap[t.payee] ?? t.payee,
          category_name: t.category
            ? (categoryMap[t.category] ?? 'Categoria desconhecida')
            : null,
          is_uncategorized: !t.category,
          amount_formatted: `R$${Math.abs((t.amount || 0) / 100).toFixed(2)}`,
          type: (t.amount || 0) < 0 ? 'despesa' : 'receita',
        }),
      );

      const budgetData = {
        transactions: enrichedTransactions,
        accounts,
        categories: categoryData.list,
        payees: payeeData || [],
        accountBalances,
        rules: rulesData || [], // ADD — RULE-DATA-01
      };

      setFetchedRules(rulesData || []);

      const token = await getActualToken();

      const response = await fetch(`${serverUrl}/ai/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-actual-token': token ?? '',
        },
        body: JSON.stringify({
          query: userMessage,
          budgetId,
          budgetData,
        }),
      });

      const data = await response.json();
      const aiResponse = data.response as string;
      const incoming = (data.pendingActions ?? []) as PendingAction[];

      // Set the new pending batch (clear any previous one)
      setPendingActions(incoming);
      setMessages(prev => [...prev, { role: 'assistant', content: aiResponse }]);
    } catch (err: unknown) {
      const errorMessage =
        err instanceof Error
          ? err.message
          : t('Could not get response from AI Agent.');
      console.error('AI Query Error:', err);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: t('Error: ') + errorMessage },
      ]);
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <View
      className={css({
        width: '300px',
        borderLeft: `1px solid ${theme.sidebarItemText}33`,
        backgroundColor: theme.sidebarBackground,
        padding: '15px',
        display: 'flex',
        flexDirection: 'column',
      })}
    >
      <div
        style={{
          fontWeight: 'bold',
          marginBottom: '10px',
          color: theme.sidebarItemText,
        }}
      >
        {t('AI Agent')}
      </div>

      <AIOnboarding />

      <View
        className={css({ flex: 1, overflowY: 'auto', marginBottom: '10px' })}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              marginBottom: '8px',
              fontSize: '12px',
              color: m.role === 'user' ? '#888' : theme.sidebarItemText,
            }}
          >
            <span style={{ whiteSpace: 'pre-wrap' }}>
              <strong>{m.role === 'user' ? t('You') : t('AI')}:</strong>{' '}
              {m.content.replace(/\\n/g, '\n').replace(/^"|"$/g, '')}
            </span>
          </div>
        ))}
      </View>

      <input
        type="text"
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && !isFetching && handleSend()}
        placeholder={t('Ask me anything about your budget...')}
        className={css({
          padding: '8px',
          borderRadius: '4px',
          border: `1px solid ${theme.sidebarItemText}33`,
          backgroundColor: theme.tableBackground,
          color: theme.sidebarItemText,
          marginBottom: '10px',
        })}
      />

      <button
        onClick={handleSend}
        disabled={isFetching}
        className={css({
          padding: '5px',
          cursor: isFetching ? 'not-allowed' : 'pointer',
          backgroundColor: theme.buttonPrimaryBackground,
          color: theme.buttonPrimaryText,
          border: 'none',
          borderRadius: '4px',
          opacity: isFetching ? 0.6 : 1,
        })}
      >
        {isFetching ? t('Fetching...') : t('Send')}
      </button>
    </View>
  );
}
