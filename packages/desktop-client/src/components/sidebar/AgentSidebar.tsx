import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { send } from '@actual-app/core/platform/client/connection';
import { q } from '@actual-app/core/shared/query';
import type { AccountEntity } from '@actual-app/core/types/models/account';
import type { CategoryEntity } from '@actual-app/core/types/models/category';
import type { TransactionEntity } from '@actual-app/core/types/models/transaction';
import { css } from '@emotion/css';

import { AIOnboarding } from '#components/AIOnboarding';
import { useServerURL } from '#components/ServerContext';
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
  const serverUrl = useServerURL();

  if (!isVisible) return null;

  const handleSend = async () => {
    if (!input.trim() || isFetching) return;

    const userMessage = input;
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setInput('');
    setIsFetching(true);

    try {
      // Pre-flight: fetch budget snapshot from loot-core (client-side)
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - 90);
      const startDate = cutoffDate.toISOString().slice(0, 10); // YYYY-MM-DD

      const [transactionResult, accounts, categoryData] = await Promise.all([
        send(
          'query',
          q('transactions')
            .filter({ date: { $gte: startDate }, tombstone: false })
            .select('*')
            .serialize(),
        ) as Promise<{ data: TransactionEntity[] }>,
        send('accounts-get') as Promise<AccountEntity[]>,
        send('get-categories') as Promise<{
          grouped: unknown[];
          list: CategoryEntity[];
        }>,
      ]);

      const budgetData = {
        transactions: transactionResult.data,
        accounts,
        categories: categoryData.list,
      };

      const budgetId = window.location.pathname.split('/')[2];
      const token = await getActualToken();

      const response = await fetch(`${serverUrl}/ai/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-actual-token': token ?? '',
        },
        body: JSON.stringify({ query: userMessage, budgetId, budgetData }),
      });

      const data = await response.json();
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: JSON.stringify(data.response) },
      ]);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : t('Could not get response from AI Agent.');
      console.error('AI Query Error:', err);
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: t('Error: ') + message },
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
            <strong>{m.role === 'user' ? t('You') : t('AI')}:</strong>{' '}
            {m.content}
          </div>
        ))}
      </View>

      <input
        type="text"
        value={input}
        onChange={e => setInput(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter' && !isFetching) void handleSend();
        }}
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
