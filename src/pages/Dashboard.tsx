import React, { useEffect } from 'react';
import { Row, Col, Card, Statistic, Table, Tag, Button, Empty, Spin } from 'antd';
import { 
  FileTextOutlined, 
  EditOutlined, 
  CheckCircleOutlined, 
  InboxOutlined,
  ClockCircleOutlined,
  MessageOutlined,
  FolderOutlined,
  ArrowRightOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/appStore';
import useAuthStore from '@/store/authStore';
import { Specimen, ROLES } from '@shared/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { dashboardStats, fetchDashboardStats, specimensLoading } = useAppStore();
  const { isAdmin } = useAuthStore();

  useEffect(() => {
    fetchDashboardStats();
  }, [fetchDashboardStats]);

  const getStatusTag = (status: Specimen['status']) => {
    const statusMap: Record<Specimen['status'], { color: string; label: string }> = {
      draft: { color: 'default', label: '草稿' },
      pending: { color: 'warning', label: '待审核' },
      approved: { color: 'success', label: '已发布' },
      archived: { color: 'default', label: '已归档' },
    };
    const cfg = statusMap[status] || statusMap.draft;
    return <Tag color={cfg.color}>{cfg.label}</Tag>;
  };

  const statsCards = [
    {
      title: '标本总数',
      value: dashboardStats?.total || 0,
      icon: <FileTextOutlined className="text-3xl text-[#1e3a5f]" />,
      color: '#1e3a5f',
      onClick: () => navigate('/specimens'),
    },
    {
      title: '草稿',
      value: dashboardStats?.draft || 0,
      icon: <EditOutlined className="text-3xl text-gray-500" />,
      color: '#64748b',
      onClick: () => navigate('/specimens?status=draft'),
    },
    {
      title: '待审核',
      value: dashboardStats?.pending || 0,
      icon: <ClockCircleOutlined className="text-3xl text-[#e85d04]" />,
      color: '#e85d04',
      onClick: () => navigate('/specimens?status=pending'),
    },
    {
      title: '已发布',
      value: dashboardStats?.approved || 0,
      icon: <CheckCircleOutlined className="text-3xl text-[#2d6a4f]" />,
      color: '#2d6a4f',
      onClick: () => navigate('/specimens?status=approved'),
    },
    {
      title: '已归档',
      value: dashboardStats?.archived || 0,
      icon: <InboxOutlined className="text-3xl text-gray-400" />,
      color: '#94a3b8',
      onClick: () => navigate('/specimens?status=archived'),
    },
    {
      title: '批注总数',
      value: dashboardStats?.annotations || 0,
      icon: <MessageOutlined className="text-3xl text-[#4a90a4]" />,
      color: '#4a90a4',
      onClick: () => navigate('/collaboration'),
    },
    {
      title: '文件总数',
      value: dashboardStats?.files || 0,
      icon: <FolderOutlined className="text-3xl text-[#6a4c93]" />,
      color: '#6a4c93',
      onClick: () => navigate('/files'),
    },
  ];

  const columns = [
    {
      title: '标本编号',
      dataIndex: 'catalogNumber',
      key: 'catalogNumber',
      width: 140,
      render: (text: string) => (
        <span className="font-mono text-[#1e3a5f]">{text}</span>
      ),
    },
    {
      title: '标本名称',
      dataIndex: 'scientificName',
      key: 'scientificName',
      ellipsis: true,
    },
    {
      title: '分类',
      dataIndex: 'taxonomy',
      key: 'taxonomy',
      width: 150,
      render: (taxonomy: any) => (
        <span className="text-sm text-gray-600">{taxonomy?.family || '-'}</span>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: Specimen['status']) => getStatusTag(status),
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: 180,
      render: (date: string) => 
        format(new Date(date), 'yyyy-MM-dd HH:mm', { locale: zhCN }),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: Specimen) => (
        <Button 
          type="link" 
          size="small"
          onClick={() => navigate(`/specimens/${record.id}`)}
        >
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">仪表盘</h1>
          <p className="text-gray-500 mt-1">查看标本数据概览和最近更新</p>
        </div>
        {isAdmin() && (
          <Button 
            type="primary"
            icon={<ArrowRightOutlined />}
            onClick={() => navigate('/specimens')}
          >
            查看全部标本
          </Button>
        )}
      </div>

      <Spin spinning={specimensLoading && !dashboardStats}>
        <Row gutter={[16, 16]}>
          {statsCards.map((stat, index) => (
            <Col xs={24} sm={12} md={8} lg={6} xl={6} key={index}>
              <Card 
                className="card-hover cursor-pointer"
                onClick={stat.onClick}
                bodyStyle={{ padding: '20px' }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">{stat.title}</p>
                    <p className="text-3xl font-bold" style={{ color: stat.color }}>
                      {stat.value}
                    </p>
                  </div>
                  <div 
                    className="w-14 h-14 rounded-xl flex items-center justify-center"
                    style={{ backgroundColor: `${stat.color}10` }}
                  >
                    {stat.icon}
                  </div>
                </div>
              </Card>
            </Col>
          ))}
        </Row>

        <Card 
          title={
            <div className="flex items-center justify-between">
              <span>最近更新的标本</span>
              <Button 
                type="link" 
                size="small"
                onClick={() => navigate('/specimens')}
              >
                查看全部 <ArrowRightOutlined />
              </Button>
            </div>
          }
          className="mt-6"
        >
          {dashboardStats?.recent && dashboardStats.recent.length > 0 ? (
            <Table
              columns={columns}
              dataSource={dashboardStats.recent}
              rowKey="id"
              pagination={false}
              size="middle"
            />
          ) : (
            <Empty description="暂无标本数据" />
          )}
        </Card>

        <Row gutter={[16, 16]} className="mt-6">
          <Col xs={24} lg={12}>
            <Card 
              title="快速操作"
              className="h-full"
            >
              <div className="grid grid-cols-2 gap-4">
                <Button 
                  type="primary"
                  size="large"
                  icon={<FileTextOutlined />}
                  onClick={() => navigate('/specimens')}
                  style={{ height: 60 }}
                  className="text-base"
                >
                  浏览标本库
                </Button>
                <Button 
                  type="primary"
                  size="large"
                  icon={<MessageOutlined />}
                  onClick={() => navigate('/collaboration')}
                  style={{ height: 60, background: '#2d6a4f', borderColor: '#2d6a4f' }}
                  className="text-base"
                >
                  协作中心
                </Button>
                <Button 
                  type="primary"
                  size="large"
                  icon={<FolderOutlined />}
                  onClick={() => navigate('/files')}
                  style={{ height: 60, background: '#e85d04', borderColor: '#e85d04' }}
                  className="text-base"
                >
                  文件管理
                </Button>
                {isAdmin() && (
                  <Button 
                    type="primary"
                    size="large"
                    icon={<InboxOutlined />}
                    onClick={() => navigate('/users')}
                    style={{ height: 60, background: '#6a4c93', borderColor: '#6a4c93' }}
                    className="text-base"
                  >
                    用户管理
                  </Button>
                )}
              </div>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card 
              title="使用说明"
              className="h-full"
            >
              <div className="space-y-3 text-gray-600">
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#1e3a5f] text-white text-xs flex items-center justify-center flex-shrink-0">1</span>
                  <p>在标本管理页面可以查看、搜索和录入新的标本元数据</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#2d6a4f] text-white text-xs flex items-center justify-center flex-shrink-0">2</span>
                  <p>点击标本详情可以查看详细信息，添加在线批注和关联文件</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#e85d04] text-white text-xs flex items-center justify-center flex-shrink-0">3</span>
                  <p>协作中心支持异地用户实时批注讨论，所有改动即时同步</p>
                </div>
                <div className="flex items-start gap-3">
                  <span className="w-6 h-6 rounded-full bg-[#6a4c93] text-white text-xs flex items-center justify-center flex-shrink-0">4</span>
                  <p>系统管理员可以在用户管理页面分配角色和权限</p>
                </div>
              </div>
            </Card>
          </Col>
        </Row>
      </Spin>
    </div>
  );
};

export default Dashboard;
