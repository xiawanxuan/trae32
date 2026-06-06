import React from 'react';
import { Badge, Tooltip, Dropdown, MenuProps, message } from 'antd';
import { WifiOutlined, CloudSyncOutlined, ExclamationCircleOutlined, SyncOutlined, DeleteOutlined, DisconnectOutlined } from '@ant-design/icons';
import useAppStore from '@/store/appStore';
import { NetworkStatus } from '@/utils/offline';

const OfflineStatus: React.FC = () => {
  const { syncState, forceSync, clearOfflineCache } = useAppStore();

  const getStatusIcon = () => {
    if (syncState.isSyncing) {
      return <SyncOutlined spin style={{ color: '#1890ff' }} />;
    }

    switch (syncState.networkStatus) {
      case NetworkStatus.ONLINE:
        return <WifiOutlined style={{ color: '#52c41a' }} />;
      case NetworkStatus.WEAK:
        return <ExclamationCircleOutlined style={{ color: '#faad14' }} />;
      case NetworkStatus.OFFLINE:
        return <DisconnectOutlined style={{ color: '#ff4d4f' }} />;
      default:
        return <WifiOutlined style={{ color: '#52c41a' }} />;
    }
  };

  const getStatusText = () => {
    if (syncState.isSyncing) {
      return '正在同步...';
    }

    switch (syncState.networkStatus) {
      case NetworkStatus.ONLINE:
        return '在线';
      case NetworkStatus.WEAK:
        return '网络较弱';
      case NetworkStatus.OFFLINE:
        return '离线模式';
      default:
        return '在线';
    }
  };

  const getStatusColor = () => {
    switch (syncState.networkStatus) {
      case NetworkStatus.ONLINE:
        return 'success';
      case NetworkStatus.WEAK:
        return 'warning';
      case NetworkStatus.OFFLINE:
        return 'error';
      default:
        return 'success';
    }
  };

  const handleForceSync = async () => {
    try {
      await forceSync();
      message.success('同步完成');
    } catch (error) {
      message.error('同步失败');
    }
  };

  const handleClearCache = async () => {
    try {
      await clearOfflineCache();
      message.success('缓存已清除');
    } catch (error) {
      message.error('清除缓存失败');
    }
  };

  const items: MenuProps['items'] = [
    {
      key: 'status',
      label: (
        <div className="text-sm text-gray-500">
          <div>网络状态: {getStatusText()}</div>
          <div>待同步: {syncState.pendingCount} 项</div>
          {syncState.failedCount > 0 && (
            <div className="text-red-500">失败: {syncState.failedCount} 项</div>
          )}
          {syncState.lastSyncTime && (
            <div>最后同步: {new Date(syncState.lastSyncTime).toLocaleString()}</div>
          )}
        </div>
      ),
      disabled: true,
    },
    { type: 'divider' },
    {
      key: 'sync',
      icon: <CloudSyncOutlined />,
      label: '立即同步',
      onClick: handleForceSync,
      disabled: syncState.isSyncing || syncState.networkStatus === NetworkStatus.OFFLINE,
    },
    {
      key: 'clear',
      icon: <DeleteOutlined />,
      label: '清除离线缓存',
      onClick: handleClearCache,
    },
  ];

  return (
    <Dropdown menu={{ items }} placement="bottomRight">
      <Tooltip title={getStatusText()}>
        <Badge
          count={syncState.pendingCount}
          size="small"
          offset={[5, -5]}
          className="cursor-pointer"
        >
          <span className="flex items-center gap-2 px-3 py-2 rounded hover:bg-gray-100 transition-colors">
            {getStatusIcon()}
            <span className="text-sm hidden md:inline">{getStatusText()}</span>
          </span>
        </Badge>
      </Tooltip>
    </Dropdown>
  );
};

export default OfflineStatus;
