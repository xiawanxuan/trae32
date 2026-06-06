import React from 'react';
import { Alert } from 'antd';
import { WifiOutlined, WarningOutlined } from '@ant-design/icons';
import useAppStore from '@/store/appStore';
import { NetworkStatus } from '@/utils/offline';

const OfflineBanner: React.FC = () => {
  const { syncState } = useAppStore();

  if (syncState.networkStatus === NetworkStatus.ONLINE && !syncState.isSyncing) {
    return null;
  }

  if (syncState.networkStatus === NetworkStatus.OFFLINE) {
    return (
      <Alert
        message="您当前处于离线模式"
        description="部分功能可能受限，您的更改将在恢复网络后自动同步。"
        type="warning"
        showIcon
        icon={<WifiOutlined />}
        className="mb-4"
        banner
      />
    );
  }

  if (syncState.networkStatus === NetworkStatus.WEAK) {
    return (
      <Alert
        message="网络连接较弱"
        description="检测到网络延迟较高，部分操作可能较慢。"
        type="info"
        showIcon
        icon={<WarningOutlined />}
        className="mb-4"
        banner
      />
    );
  }

  if (syncState.isSyncing) {
    return (
      <Alert
        message="正在同步数据..."
        description={`待同步项: ${syncState.pendingCount}，请稍候或继续操作。`}
        type="info"
        showIcon
        icon={<WarningOutlined />}
        className="mb-4"
        banner
      />
    );
  }

  return null;
};

export default OfflineBanner;
