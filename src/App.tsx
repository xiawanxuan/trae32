import React from 'react';
import { ConfigProvider, App as AntdApp, theme } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AppRouter from '@/router';
import '@/styles/global.css';

const App: React.FC = () => {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#1e3a5f',
          colorSuccess: '#2d6a4f',
          colorWarning: '#e85d04',
          colorError: '#d62828',
          colorInfo: '#4a90a4',
          borderRadius: 8,
          fontSize: 14,
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
        },
        components: {
          Button: {
            controlHeight: 36,
            borderRadius: 6,
          },
          Input: {
            controlHeight: 40,
            borderRadius: 6,
          },
          Card: {
            borderRadius: 12,
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          },
          Table: {
            headerBg: '#f8fafc',
            headerColor: '#475569',
            borderRadius: 12,
          },
          Menu: {
            itemSelectedColor: '#1e3a5f',
            itemSelectedBg: 'rgba(30, 58, 95, 0.1)',
            itemHoverBg: 'rgba(30, 58, 95, 0.05)',
          },
        },
        algorithm: theme.defaultAlgorithm,
      }}
    >
      <AntdApp>
        <AppRouter />
      </AntdApp>
    </ConfigProvider>
  );
};

export default App;
