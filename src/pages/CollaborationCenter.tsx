import React, { useEffect, useState } from 'react';
import { 
  Card, 
  List, 
  Avatar, 
  Tag, 
  Button, 
  Input, 
  Select,
  Space,
  Empty,
  Spin,
  Tabs,
  Row,
  Col,
  Statistic,
  Badge
} from 'antd';
import { 
  MessageOutlined, 
  SearchOutlined, 
  ClockCircleOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ArrowRightOutlined,
  UserOutlined,
  FilterOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/appStore';
import useAuthStore from '@/store/authStore';
import { Annotation, ANNOTATION_STATUS } from '@shared/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';
import { annotationAPI } from '@/services/api';

const { Option } = Select;

const CollaborationCenter: React.FC = () => {
  const navigate = useNavigate();
  const { isResearcher } = useAuthStore();
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<Annotation['status'] | 'all'>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [keyword, setKeyword] = useState('');

  useEffect(() => {
    loadAnnotations();
  }, [statusFilter, priorityFilter, keyword]);

  const loadAnnotations = async () => {
    setLoading(true);
    try {
      const allAnnotations = await annotationAPI.getRecentAnnotations(100);
      
      let filtered = allAnnotations;
      if (statusFilter !== 'all') {
        filtered = filtered.filter(a => a.status === statusFilter);
      }
      if (priorityFilter !== 'all') {
        filtered = filtered.filter(a => a.priority === priorityFilter);
      }
      if (keyword) {
        const kw = keyword.toLowerCase();
        filtered = filtered.filter(a => 
          a.content.toLowerCase().includes(kw) ||
          a.specimen?.scientificName?.toLowerCase().includes(kw) ||
          a.createdBy.name.toLowerCase().includes(kw)
        );
      }
      
      setAnnotations(filtered);
    } catch (error) {
      console.error('Load annotations error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusTag = (status: Annotation['status']) => {
    const statusMap: Record<string, { color: string; label: string; icon: React.ReactNode }> = {
      open: { color: 'processing', label: '进行中', icon: <ClockCircleOutlined /> },
      resolved: { color: 'success', label: '已解决', icon: <CheckCircleOutlined /> },
      closed: { color: 'default', label: '已关闭', icon: <CloseCircleOutlined /> },
    };
    const cfg = statusMap[status] || statusMap.open;
    return <Tag color={cfg.color} icon={cfg.icon}>{cfg.label}</Tag>;
  };

  const getPriorityTag = (priority: string) => {
    const priorityMap: Record<string, { color: string; label: string }> = {
      high: { color: 'red', label: '高优先级' },
      normal: { color: 'blue', label: '普通' },
      low: { color: 'default', label: '低优先级' },
    };
    const cfg = priorityMap[priority] || priorityMap.normal;
    return <Tag color={cfg.color}>{cfg.label}</Tag>;
  };

  const stats = {
    total: annotations.length,
    open: annotations.filter(a => a.status === 'open').length,
    resolved: annotations.filter(a => a.status === 'resolved').length,
    highPriority: annotations.filter(a => a.priority === 'high' && a.status === 'open').length,
  };

  const tabItems = [
    {
      key: 'all',
      label: (
        <span>
          全部批注
          <Badge count={stats.total} className="ml-2" />
        </span>
      ),
    },
    {
      key: 'open',
      label: (
        <span>
          进行中
          <Badge count={stats.open} className="ml-2" style={{ backgroundColor: '#e85d04' }} />
        </span>
      ),
    },
    {
      key: 'resolved',
      label: (
        <span>
          已解决
          <Badge count={stats.resolved} className="ml-2" />
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">协作中心</h1>
          <p className="text-gray-500 mt-1">跨地域研究人员实时协作讨论</p>
        </div>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="批注总数"
              value={stats.total}
              prefix={<MessageOutlined className="text-[#1e3a5f]" />}
              valueStyle={{ color: '#1e3a5f' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="进行中"
              value={stats.open}
              prefix={<ClockCircleOutlined className="text-[#e85d04]" />}
              valueStyle={{ color: '#e85d04' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="已解决"
              value={stats.resolved}
              prefix={<CheckCircleOutlined className="text-[#2d6a4f]" />}
              valueStyle={{ color: '#2d6a4f' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="高优先级"
              value={stats.highPriority}
              prefix={<Badge status="error" />}
              valueStyle={{ color: '#d62828' }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <div className="flex flex-wrap gap-4 items-center">
          <Input
            placeholder="搜索批注内容、标本、作者"
            prefix={<SearchOutlined />}
            style={{ width: 280 }}
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
          />
          <Select
            placeholder="状态筛选"
            style={{ width: 140 }}
            value={statusFilter}
            onChange={setStatusFilter}
            allowClear
          >
            <Option value="all">全部状态</Option>
            <Option value="open">进行中</Option>
            <Option value="resolved">已解决</Option>
            <Option value="closed">已关闭</Option>
          </Select>
          <Select
            placeholder="优先级筛选"
            style={{ width: 140 }}
            value={priorityFilter}
            onChange={setPriorityFilter}
            allowClear
          >
            <Option value="all">全部优先级</Option>
            <Option value="high">高优先级</Option>
            <Option value="normal">普通</Option>
            <Option value="low">低优先级</Option>
          </Select>
          <Button icon={<FilterOutlined />} onClick={loadAnnotations}>
            刷新
          </Button>
        </div>
      </Card>

      <Card bodyStyle={{ padding: 0 }}>
        <Tabs 
          items={tabItems}
          className="px-6 pt-4"
          onChange={(key) => setStatusFilter(key as any)}
        />
        
        <div className="px-6 pb-6">
          <Spin spinning={loading}>
            {annotations.length > 0 ? (
              <List
                dataSource={annotations}
                renderItem={(annotation) => (
                  <List.Item
                    key={annotation.id}
                    className="flex items-start gap-4 py-4 border-b border-gray-100 last:border-0"
                    actions={[
                      <Button 
                        type="link" 
                        size="small"
                        onClick={() => navigate(`/specimens/${annotation.specimenId}#annotations`)}
                      >
                        查看详情 <ArrowRightOutlined />
                      </Button>
                    ]}
                  >
                    <Avatar 
                      size="large"
                      style={{ 
                        backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(annotation.createdBy.id) % 4]
                      }}
                      icon={<UserOutlined />}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-medium text-gray-800">{annotation.createdBy.name}</span>
                        <span className="text-xs text-gray-500">
                          {format(new Date(annotation.createdAt), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                        </span>
                        {getStatusTag(annotation.status)}
                        {getPriorityTag(annotation.priority)}
                      </div>
                      
                      <p className="text-gray-700 mb-2 line-clamp-2">{annotation.content}</p>
                      
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span 
                          className="text-[#1e3a5f] cursor-pointer hover:underline"
                          onClick={() => navigate(`/specimens/${annotation.specimenId}`)}
                        >
                          📄 {annotation.specimen?.catalogNumber} - {annotation.specimen?.scientificName}
                        </span>
                        {annotation.replies && annotation.replies.length > 0 && (
                          <span>💬 {annotation.replies.length} 条回复</span>
                        )}
                      </div>
                      
                      {annotation.replies && annotation.replies.length > 0 && (
                        <div className="mt-3 bg-gray-50 rounded-lg p-3">
                          <div className="text-xs text-gray-500 mb-2">最新回复</div>
                          {annotation.replies.slice(0, 2).map((reply) => (
                            <div key={reply.id} className="flex items-start gap-2 mb-2 last:mb-0">
                              <Avatar 
                                size="small"
                                style={{ 
                                  backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(reply.createdBy.id) % 4]
                                }}
                              >
                                {reply.createdBy.name?.charAt(0)}
                              </Avatar>
                              <div className="flex-1">
                                <span className="text-sm font-medium text-gray-700">{reply.createdBy.name}：</span>
                                <span className="text-sm text-gray-600">{reply.content}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </List.Item>
                )}
              />
            ) : (
              <div className="py-16">
                <Empty 
                  description={
                    <div className="text-gray-500">
                      <MessageOutlined className="text-5xl mb-3 text-gray-300" />
                      <p className="text-lg">暂无批注数据</p>
                      <p className="text-sm mt-1">进入标本详情页添加批注开始协作</p>
                      <Button 
                        type="primary" 
                        className="mt-4"
                        onClick={() => navigate('/specimens')}
                      >
                        浏览标本
                      </Button>
                    </div>
                  } 
                />
              </div>
            )}
          </Spin>
        </div>
      </Card>

      <Card>
        <div className="flex items-start gap-4">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #1e3a5f 0%, #2d6a4f 100%)' }}
          >
            💡
          </div>
          <div>
            <h3 className="font-medium text-gray-800 mb-1">协作功能说明</h3>
            <div className="text-gray-600 text-sm space-y-1">
              <p>• 支持异地研究人员对同一标本进行实时批注讨论</p>
              <p>• 所有批注通过 WebSocket 实时同步，无需刷新页面</p>
              <p>• 可设置批注优先级，重要问题优先处理</p>
              <p>• 支持回复讨论，完整保留交流历史</p>
              <p>• 批注状态跟踪：进行中 → 已解决 → 已关闭</p>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default CollaborationCenter;
