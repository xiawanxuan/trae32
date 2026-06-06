import React, { useEffect } from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge, Button, Space } from 'antd';
import { 
  DashboardOutlined, 
  FileTextOutlined, 
  MessageOutlined, 
  FolderOutlined, 
  TeamOutlined, 
  UserOutlined,
  LogoutOutlined,
  SettingOutlined,
  MenuUnfoldOutlined,
  MenuFoldOutlined,
  BellOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import useAppStore from '@/store/appStore';
import { ROLES, PERMISSIONS } from '@shared/types';
import { OfflineStatus, OfflineBanner } from '@/components/OfflineStatus';

const { Header, Sider, Content } = Layout;

const MainLayout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAdmin, isCurator, isResearcher, hasPermission } = useAuthStore();
  const { sidebarCollapsed, toggleSidebar, initSocketListeners, onlineUsers } = useAppStore();

  useEffect(() => {
    const cleanupSocket = initSocketListeners();
    
    return () => {
      cleanupSocket();
    };
  }, [initSocketListeners]);

  const menuItems = [
    {
      key: '/dashboard',
      icon: <DashboardOutlined />,
      label: '仪表盘',
    },
    {
      key: '/specimens',
      icon: <FileTextOutlined />,
      label: '标本管理',
    },
    {
      key: '/collaboration',
      icon: <MessageOutlined />,
      label: '协作中心',
    },
    {
      key: '/files',
      icon: <FolderOutlined />,
      label: '文件管理',
    },
    ...(isAdmin() ? [{
      key: '/users',
      icon: <TeamOutlined />,
      label: '用户管理',
    }] : []),
    {
      key: '/profile',
      icon: <UserOutlined />,
      label: '个人中心',
    },
  ];

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate('/profile'),
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '账户设置',
      onClick: () => navigate('/profile'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  const getRoleLabel = (role: string) => {
    const roleMap: Record<string, string> = {
      [ROLES.ADMIN]: '系统管理员',
      [ROLES.CURATOR]: '标本管理员',
      [ROLES.RESEARCHER]: '研究员',
      [ROLES.GUEST]: '访客',
    };
    return roleMap[role] || role;
  };

  const selectedKey = location.pathname.startsWith('/specimens/') 
    ? '/specimens' 
    : location.pathname;

  return (
    <Layout className="min-h-screen">
      <Sider
        trigger={null}
        collapsible
        collapsed={sidebarCollapsed}
        theme="dark"
        width={260}
        style={{
          background: 'linear-gradient(180deg, #1e3a5f 0%, #0f2744 100%)',
          boxShadow: '2px 0 8px rgba(0,0,0,0.1)',
        }}
      >
        <div className="flex items-center justify-center h-16 border-b border-white/10">
          <h1 
            className={`text-white font-bold transition-all duration-300 ${
              sidebarCollapsed ? 'text-xl' : 'text-2xl'
            }`}
          >
            {sidebarCollapsed ? '标本' : '标本协作系统'}
          </h1>
        </div>
        
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={handleMenuClick}
          className="border-r-0 mt-4"
          style={{
            background: 'transparent',
          }}
        />
        
        {!sidebarCollapsed && onlineUsers.length > 0 && (
          <div className="absolute bottom-4 left-0 right-0 px-4">
            <div className="bg-white/10 rounded-lg p-3">
              <div className="text-white/60 text-xs mb-2">在线用户 ({onlineUsers.length})</div>
              <div className="flex flex-wrap gap-1">
                {onlineUsers.slice(0, 6).map((u) => (
                  <Tooltip key={u.userId} title={u.userName}>
                    <Avatar 
                      size="small" 
                      className="cursor-pointer"
                      style={{ 
                        backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(u.userId) % 4] 
                      }}
                    >
                      {u.userName?.charAt(0)}
                    </Avatar>
                  </Tooltip>
                ))}
                {onlineUsers.length > 6 && (
                  <Avatar size="small" className="bg-white/20">
                    +{onlineUsers.length - 6}
                  </Avatar>
                )}
              </div>
            </div>
          </div>
        )}
      </Sider>
      
      <Layout>
        <Header 
          className="bg-white px-6 flex items-center justify-between shadow-sm"
          style={{ height: 64 }}
        >
          <div className="flex items-center gap-4">
            <Button
              type="text"
              icon={sidebarCollapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={toggleSidebar}
              className="text-gray-600 hover:text-primary"
            />
            <div className="text-gray-500">
              {new Date().toLocaleDateString('zh-CN', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                weekday: 'long' 
              })}
            </div>
          </div>
          
          <Space size="middle">
            <OfflineStatus />
            
            <Badge count={0} offset={[0, 2]}>
              <Button 
                type="text" 
                icon={<BellOutlined className="text-xl" />}
                className="text-gray-600 hover:text-primary"
              />
            </Badge>
            
            <Dropdown 
              menu={{ items: userMenuItems }} 
              placement="bottomRight"
              trigger={['click']}
            >
              <div className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 px-3 py-2 rounded-lg transition-colors">
                <Avatar 
                  style={{ 
                    backgroundColor: '#2d6a4f',
                    boxShadow: '0 2px 8px rgba(45, 106, 79, 0.3)'
                  }}
                >
                  {user?.name?.charAt(0)}
                </Avatar>
                <div className="text-left">
                  <div className="font-medium text-gray-800">{user?.name}</div>
                  <div className="text-xs text-gray-500">{getRoleLabel(user?.role || '')}</div>
                </div>
              </div>
            </Dropdown>
          </Space>
        </Header>
        
        <Content 
          className="bg-gray-50 overflow-auto"
          style={{ minHeight: 'calc(100vh - 64px)' }}
        >
          <OfflineBanner />
          <div className="p-6">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  );
};

import { Tooltip } from 'antd';
export default MainLayout;
