import React, { useEffect, useState } from 'react';
import { 
  Card, 
  Table, 
  Button, 
  Input, 
  Select, 
  Space, 
  Tag, 
  Modal,
  Form,
  message,
  Popconfirm,
  Empty,
  Spin,
  Row,
  Col,
  Statistic,
  Tooltip,
  Avatar,
  Switch
} from 'antd';
import { 
  PlusOutlined, 
  SearchOutlined, 
  FilterOutlined,
  ReloadOutlined,
  DeleteOutlined,
  EditOutlined,
  TeamOutlined,
  UserOutlined,
  SafetyCertificateOutlined,
  StopOutlined,
  CheckCircleOutlined
} from '@ant-design/icons';
import useAppStore from '@/store/appStore';
import useAuthStore from '@/store/authStore';
import { userAPI } from '@/services/api';
import { User, Role, ROLES } from '@shared/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const { Option } = Select;

const UserManagement: React.FC = () => {
  const { isAdmin } = useAuthStore();
  
  const [users, setUsers] = useState<User[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [roles, setRoles] = useState<Role[]>([]);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [filters, setFilters] = useState<any>({});
  const [searchKeyword, setSearchKeyword] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [createForm] = Form.useForm();
  const [editForm] = Form.useForm();

  useEffect(() => {
    loadData();
    loadRoles();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadData = () => {
    setLoading(true);
    userAPI.getUsers({
      ...filters,
      page: pagination.current,
      pageSize: pagination.pageSize,
      keyword: searchKeyword || undefined,
      role: roleFilter || undefined,
      status: statusFilter || undefined,
    }).then((res) => {
      setUsers(res.items);
      setUsersTotal(res.total);
      setLoading(false);
    }).catch(() => {
      setLoading(false);
    });
  };

  const loadRoles = async () => {
    try {
      const data = await userAPI.getRoles();
      setRoles(data);
    } catch (error) {
      console.error('Load roles error:', error);
    }
  };

  const handleCreateUser = async (values: any) => {
    try {
      await userAPI.createUser(values);
      message.success('用户创建成功');
      setCreateModalVisible(false);
      createForm.resetFields();
      loadData();
    } catch (error: any) {
      message.error(error.message || '创建失败');
    }
  };

  const handleUpdateUser = async (values: any) => {
    if (!selectedUser) return;
    try {
      await userAPI.updateUser(selectedUser.id, values);
      message.success('用户信息已更新');
      setEditModalVisible(false);
      setSelectedUser(null);
      editForm.resetFields();
      loadData();
    } catch (error: any) {
      message.error(error.message || '更新失败');
    }
  };

  const handleUpdateRole = async (userId: string, role: string) => {
    try {
      await userAPI.updateUserRole(userId, role);
      message.success('角色已更新');
      loadData();
    } catch (error: any) {
      message.error(error.message || '更新失败');
    }
  };

  const handleToggleStatus = async (user: User, checked: boolean) => {
    try {
      await userAPI.updateUserStatus(user.id, checked ? 'active' : 'inactive');
      message.success(`用户已${checked ? '启用' : '禁用'}`);
      loadData();
    } catch (error: any) {
      message.error(error.message || '操作失败');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    try {
      await userAPI.deleteUser(userId);
      message.success('用户已删除');
      loadData();
    } catch (error: any) {
      message.error(error.message || '删除失败');
    }
  };

  const handleSearch = () => {
    setFilters({});
    setPagination({ ...pagination, current: 1 });
  };

  const handleReset = () => {
    setSearchKeyword('');
    setRoleFilter('');
    setStatusFilter('');
    setFilters({});
    setPagination({ ...pagination, current: 1 });
  };

  const getRoleLabel = (role: string) => {
    const roleMap: Record<string, { label: string; color: string }> = {
      [ROLES.ADMIN]: { label: '系统管理员', color: '#d62828' },
      [ROLES.CURATOR]: { label: '标本管理员', color: '#1e3a5f' },
      [ROLES.RESEARCHER]: { label: '研究员', color: '#2d6a4f' },
      [ROLES.GUEST]: { label: '访客', color: '#64748b' },
    };
    return roleMap[role] || { label: role, color: '#64748b' };
  };

  const getStatusTag = (status: User['status']) => {
    const statusMap: Record<string, { color: string; label: string; icon: React.ReactNode }> = {
      active: { color: 'success', label: '正常', icon: <CheckCircleOutlined /> },
      disabled: { color: 'default', label: '已禁用', icon: <StopOutlined /> },
    };
    const cfg = statusMap[status] || statusMap.active;
    return <Tag color={cfg.color} icon={cfg.icon}>{cfg.label}</Tag>;
  };

  const stats = {
    total: usersTotal,
    admin: users.filter(u => u.role === ROLES.ADMIN).length,
    curator: users.filter(u => u.role === ROLES.CURATOR).length,
    researcher: users.filter(u => u.role === ROLES.RESEARCHER).length,
    active: users.filter(u => u.status === 'active').length,
  };

  const columns = [
    {
      title: '用户',
      dataIndex: 'name',
      key: 'name',
      render: (text: string, record: User) => (
        <div className="flex items-center gap-3">
          <Avatar 
            style={{ 
              backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(record.id) % 4]
            }}
            icon={<UserOutlined />}
          >
            {text?.charAt(0)}
          </Avatar>
          <div>
            <div className="font-medium text-gray-800">{text}</div>
            <div className="text-xs text-gray-500">@{record.username}</div>
          </div>
        </div>
      ),
    },
    {
      title: '邮箱',
      dataIndex: 'email',
      key: 'email',
      width: 200,
      render: (text: string) => (
        <a href={`mailto:${text}`} className="text-[#1e3a5f]">{text}</a>
      ),
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 140,
      render: (role: string, record: User) => {
        const cfg = getRoleLabel(role);
        return (
          <Select
            value={role}
            style={{ width: 130 }}
            size="small"
            onChange={(newRole) => handleUpdateRole(record.id, newRole)}
            disabled={record.username === 'admin'}
          >
            {roles.map((r) => (
              <Option key={r.name} value={r.name}>
                <Tag color={getRoleLabel(r.name).color} style={{ margin: 0 }}>
                  {r.displayName}
                </Tag>
              </Option>
            ))}
          </Select>
        );
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: User['status'], record: User) => (
        <div className="flex items-center gap-2">
          <Switch
            checked={status === 'active'}
            onChange={(checked) => handleToggleStatus(record, checked)}
            disabled={record.username === 'admin'}
            size="small"
          />
          {getStatusTag(status)}
        </div>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => 
        format(new Date(date), 'yyyy-MM-dd HH:mm', { locale: zhCN }),
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right' as const,
      width: 150,
      render: (_: any, record: User) => (
        <Space size="small">
          <Tooltip title="编辑">
            <Button 
              type="text" 
              size="small" 
              icon={<EditOutlined />}
              onClick={() => {
                setSelectedUser(record);
                editForm.setFieldsValue(record);
                setEditModalVisible(true);
              }}
            />
          </Tooltip>
          {record.username !== 'admin' && (
            <Popconfirm
              title="确定要删除这个用户吗？"
              description="删除后数据将无法恢复"
              onConfirm={() => handleDeleteUser(record.id)}
              okText="删除"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Tooltip title="删除">
                <Button 
                  type="text" 
                  size="small" 
                  danger
                  icon={<DeleteOutlined />}
                />
              </Tooltip>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">用户管理</h1>
          <p className="text-gray-500 mt-1">管理系统用户和权限分配</p>
        </div>
        <Button 
          type="primary" 
          icon={<PlusOutlined />}
          size="large"
          onClick={() => setCreateModalVisible(true)}
        >
          添加用户
        </Button>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="用户总数"
              value={usersTotal}
              prefix={<TeamOutlined className="text-[#1e3a5f]" />}
              valueStyle={{ color: '#1e3a5f' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="系统管理员"
              value={stats.admin}
              prefix={<SafetyCertificateOutlined className="text-[#d62828]" />}
              valueStyle={{ color: '#d62828' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="标本管理员"
              value={stats.curator}
              prefix={<UserOutlined className="text-[#1e3a5f]" />}
              valueStyle={{ color: '#1e3a5f' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card className="card-hover">
            <Statistic
              title="研究员"
              value={stats.researcher}
              prefix={<UserOutlined className="text-[#2d6a4f]" />}
              valueStyle={{ color: '#2d6a4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <div className="flex flex-wrap gap-4 items-center">
          <Input
            placeholder="搜索用户名、姓名、邮箱"
            prefix={<SearchOutlined />}
            style={{ width: 260 }}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={handleSearch}
            allowClear
          />
          <Select
            placeholder="角色筛选"
            style={{ width: 140 }}
            value={roleFilter || undefined}
            onChange={setRoleFilter}
            allowClear
          >
            {roles.map((r) => (
              <Option key={r.name} value={r.name}>
                {r.displayName}
              </Option>
            ))}
          </Select>
          <Select
            placeholder="状态筛选"
            style={{ width: 140 }}
            value={statusFilter || undefined}
            onChange={setStatusFilter}
            allowClear
          >
            <Option value="active">正常</Option>
            <Option value="disabled">已禁用</Option>
          </Select>
          <Space>
            <Button type="primary" icon={<FilterOutlined />} onClick={handleSearch}>
              筛选
            </Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>
              重置
            </Button>
          </Space>
        </div>
      </Card>

      <Card bodyStyle={{ padding: 0 }}>
        <Spin spinning={loading}>
          <Table
            columns={columns}
            dataSource={users}
            rowKey="id"
            scroll={{ x: 900 }}
            pagination={{
              ...pagination,
              total: usersTotal,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 位用户`,
              onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
            }}
            locale={{
              emptyText: (
                <Empty 
                  description={
                    <div className="text-gray-500">
                      <TeamOutlined className="text-4xl mb-2 text-gray-300" />
                      <p>暂无用户数据</p>
                      <p className="text-sm">点击右上角添加新用户</p>
                    </div>
                  } 
                />
              ),
            }}
          />
        </Spin>
      </Card>

      <Card>
        <div className="flex items-start gap-4">
          <div 
            className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #d62828 0%, #1e3a5f 100%)' }}
          >
            🔐
          </div>
          <div>
            <h3 className="font-medium text-gray-800 mb-1">权限系统说明</h3>
            <div className="text-gray-600 text-sm space-y-1">
              <p>• <strong style={{ color: '#d62828' }}>系统管理员</strong>：拥有系统所有权限，可管理用户和角色</p>
              <p>• <strong style={{ color: '#1e3a5f' }}>标本管理员</strong>：可管理标本数据、审核发布、管理文件</p>
              <p>• <strong style={{ color: '#2d6a4f' }}>研究员</strong>：可录入标本、添加批注、上传文件</p>
              <p>• <strong style={{ color: '#64748b' }}>访客</strong>：仅可查看已发布的标本和批注</p>
            </div>
          </div>
        </div>
      </Card>

      <Modal
        title="添加新用户"
        open={createModalVisible}
        onCancel={() => {
          setCreateModalVisible(false);
          createForm.resetFields();
        }}
        footer={null}
        width={500}
        destroyOnClose
      >
        <Form
          form={createForm}
          layout="vertical"
          onFinish={handleCreateUser}
          className="mt-4"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入真实姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="username"
                label="用户名"
                rules={[
                  { required: true, message: '请输入用户名' },
                  { min: 4, max: 20, message: '用户名长度在4-20个字符' },
                ]}
              >
                <Input placeholder="请输入用户名" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="email"
            label="邮箱"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' },
            ]}
          >
            <Input placeholder="请输入邮箱" />
          </Form.Item>
          <Form.Item
            name="password"
            label="初始密码"
            rules={[
              { required: true, message: '请输入初始密码' },
              { min: 6, max: 32, message: '密码长度在6-32个字符' },
            ]}
          >
            <Input.Password placeholder="请输入初始密码" />
          </Form.Item>
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select placeholder="请选择用户角色">
              {roles.map((r) => (
                <Option key={r.name} value={r.name}>
                  {r.displayName}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item className="text-right mb-0">
            <Space>
              <Button onClick={() => {
                setCreateModalVisible(false);
                createForm.resetFields();
              }}>取消</Button>
              <Button type="primary" htmlType="submit">
                创建用户
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="编辑用户信息"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          setSelectedUser(null);
          editForm.resetFields();
        }}
        footer={null}
        width={500}
        destroyOnClose
      >
        <Form
          form={editForm}
          layout="vertical"
          onFinish={handleUpdateUser}
          className="mt-4"
        >
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入姓名' }]}
          >
            <Input placeholder="请输入真实姓名" />
          </Form.Item>
          <Form.Item
            name="email"
            label="邮箱"
            rules={[
              { required: true, message: '请输入邮箱' },
              { type: 'email', message: '请输入有效的邮箱地址' },
            ]}
          >
            <Input placeholder="请输入邮箱" disabled={selectedUser?.username === 'admin'} />
          </Form.Item>
          <Form.Item className="text-right mb-0">
            <Space>
              <Button onClick={() => {
                setEditModalVisible(false);
                setSelectedUser(null);
                editForm.resetFields();
              }}>取消</Button>
              <Button type="primary" htmlType="submit">
                保存修改
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default UserManagement;
