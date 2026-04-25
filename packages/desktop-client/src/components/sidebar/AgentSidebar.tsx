import React from 'react';
import { useTranslation } from 'react-i18next';

import { theme } from '@actual-app/components/theme';
import { View } from '@actual-app/components/view';
import { css } from '@emotion/css';

type AgentSidebarProps = {
  isVisible: boolean;
  onToggle: () => void;
};

export function AgentSidebar({
  isVisible,
  onToggle: _onToggle,
}: AgentSidebarProps) {
  const { t } = useTranslation();

  if (!isVisible) return null;

  return (
    <View
      className={css({
        width: '250px',
        borderLeft: `1px solid ${theme.sidebarItemText}33`,
        backgroundColor: theme.sidebarBackground,
        padding: '10px',
        color: theme.sidebarItemText,
      })}
    >
      <div style={{ fontWeight: 'bold', marginBottom: '10px' }}>
        {t('AI Agent')}
      </div>
      <div style={{ fontSize: '12px' }}>
        {t('Ask me anything about your budget...')}
      </div>
    </View>
  );
}
