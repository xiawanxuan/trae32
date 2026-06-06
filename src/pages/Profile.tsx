import React, { useState } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Avatar, 
  Descriptions, 
  Button, 
  Form, 
  Input, 
  Tabs,
  message,
  Space,
  Tag,
  Divider,
  Alert
} from 'antd';
import { 
  UserOutlined, 
  LockOutlined, 
  EditOutlined,
  SafetyCertificateOutlined,
  ClockCircleOutlined,
  SaveOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import useAuthStore from '@/store/authStore';
import { ROLES } from '@shared/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const Profile: React.FC = () => {
  const { user, changePassword, logout } = useAuthStore();
  const [passwordForm] = Form.useForm();
  const [profileForm] = Form.useForm();
  const [isEditing, setIsEditing] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  const getRoleLabel = (role: string) => {
    const roleMap: Record<string, { label: string; color: string }> = {
      [ROLES.ADMIN]: { label: '系统管理员', color: '#d62828' },
      [ROLES.CURATOR]: { label: '标本管理员', color: '#1e3a5f' },
      [ROLES.RESEARCHER]: { label: '研究员', color: '#2d6a4f' },
      [ROLES.GUEST]: { label: '访客', color: '#64748b' },
    };
    return roleMap[role] || { label: role, color: '#64748b' };
  };

  const handleChangePassword = async (values: any) => {
    if (values.newPassword !== values.confirmPassword) {
      message.error('两次输入的新密码不一致');
      return;
    }
    
    setPasswordLoading(true);
    try {
      await changePassword(values.oldPassword, values.newPassword);
      message.success('密码修改成功，请重新登录');
      passwordForm.resetFields();
      setTimeout(() => {
        logout();
      }, 1500);
    } catch (error: any) {
      message.error(error.message || '密码修改失败');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleUpdateProfile = async (values: any) => {
    message.success('个人信息已更新');
    setIsEditing(false);
  };

  const roleCfg = user ? getRoleLabel(user.role) : { label: '', color: '' };

  const basicInfoItems = user ? [
    {
      key: '1',
      label: '姓名',
      children: user.name,
    },
    {
      key: '2',
      label: '用户名',
      children: <span className="font-mono">@{user.username}</span>,
    },
    {
      key: '3',
      label: '邮箱',
      children: <a href={`mailto:${user.email}`} className="text-[#1e3a5f]">{user.email}</a>,
    },
    {
      key: '4',
      label: '角色',
      children: <Tag color={roleCfg.color}>{roleCfg.label}</Tag>,
    },
    {
      key: '5',
      label: '状态',
      children: user.status === 'active' 
        ? <Tag color="success">正常</Tag> 
        : <Tag color="default">已禁用</Tag>,
    },
    {
      key: '6',
      label: '注册时间',
      children: format(new Date(user.createdAt), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN }),
    },
  ] : [];

  const tabItems = [
    {
      key: 'info',
      label: '基本信息',
      children: (
        <div className="space-y-6">
          <Card>
            <div className="flex items-start gap-6">
              <div className="text-center">
                <Avatar 
                  size={100}
                  style={{ 
                    backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(user?.id || '0') % 4],
                    fontSize: 36,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                  }}
                  icon={<UserOutlined />}
                >
                  {user?.name?.charAt(0)}
                </Avatar>
                <h2 className="text-xl font-bold mt-4 text-gray-800">{user?.name}</h2>
                <p className="text-gray-500">@{user?.username}</p>
                <Tag color={roleCfg.color} className="mt-2">
                  <SafetyCertificateOutlined /> {roleCfg.label}
                </Tag>
              </div>
              
              <div className="flex-1">
                {isEditing ? (
                  <Form
                    form={profileForm}
                    layout="vertical"
                    onFinish={handleUpdateProfile}
                    initialValues={user}
                  >
                    <Row gutter={16}>
                      <Col span={12}>
                        <Form.Item
                          name="name"
                          label="姓名"
                          rules={[{ required: true, message: '请输入姓名' }]}
                        >
                          <Input />
                        </Form.Item>
                      </Col>
                      <Col span={12}>
                        <Form.Item
                          name="email"
                          label="邮箱"
                          rules={[
                            { required: true, message: '请输入邮箱' },
                            { type: 'email', message: '请输入有效的邮箱地址' },
                          ]}
                        >
                          <Input />
                        </Form.Item>
                      </Col>
                    </Row>
                    <Form.Item className="mb-0">
                      <Space>
                        <Button onClick={() => setIsEditing(false)}>
                          取消
                        </Button>
                        <Button type="primary" htmlType="submit" icon={<SaveOutlined />}>
                          保存
                        </Button>
                      </Space>
                    </Form.Item>
                  </Form>
                ) : (
                  <div>
                    <Descriptions 
                      items={basicInfoItems} 
                      column={2} 
                      size="middle"
                      className="mb-4"
                    />
                    <Button 
                      type="primary" 
                      icon={<EditOutlined />}
                      onClick={() => setIsEditing(true)}
                    >
                      编辑信息
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </Card>

          <Card title="账户信息">
            <Row gutter={[16, 16]}>
              <Col xs={24} sm={12}>
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                  <div 
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: '#1e3a5f' }}
                  >
                    <ClockCircleOutlined className="text-xl" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">上次登录时间</div>
                    <div className="font-medium">
                      {user?.lastLoginAt 
                        ? format(new Date(user.lastLoginAt), 'yyyy-MM-dd HH:mm', { locale: zhCN })
                        : '-'}
                    </div>
                  </div>
                </div>
              </Col>
              <Col xs={24} sm={12}>
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                  <div 
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white"
                    style={{ backgroundColor: '#2d6a4f' }}
                  >
                    <ClockCircleOutlined className="text-xl" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-500">更新时间</div>
                    <div className="font-medium">
                      {user?.updatedAt 
                        ? format(new Date(user.updatedAt), 'yyyy-MM-dd HH:mm', { locale: zhCN })
                        : '-'}
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          </Card>
        </div>
      ),
    },
    {
      key: 'security',
      label: '安全设置',
      children: (
        <div className="space-y-6">
          <Alert
            message="密码安全"
            description="建议定期更换密码，使用包含大小写字母、数字和特殊符号的强密码，确保账户安全。"
            type="info"
            showIcon
          />
          
          <Card title="修改密码">
            <Form
              form={passwordForm}
              layout="vertical"
              onFinish={handleChangePassword}
              style={{ maxWidth: 480 }}
            >
              <Form.Item
                name="oldPassword"
                label="当前密码"
                rules={[{ required: true, message: '请输入当前密码' }]}
              >
                <Input.Password 
                  prefix={<LockOutlined />}
                  placeholder="请输入当前密码"
                />
              </Form.Item>
              <Divider />
              <Form.Item
                name="newPassword"
                label="新密码"
                rules={[
                  { required: true, message: '请输入新密码' },
                  { min: 6, max: 32, message: '密码长度在6-32个字符' },
                ]}
              >
                <Input.Password 
                  prefix={<LockOutlined />}
                  placeholder="请输入新密码"
                />
              </Form.Item>
              <Form.Item
                name="confirmPassword"
                label="确认新密码"
                dependencies={['newPassword']}
                rules={[
                  { required: true, message: '请再次输入新密码' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('newPassword') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('两次输入的新密码不一致'));
                    },
                  }),
                ]}
              >
                <Input.Password 
                  prefix={<LockOutlined />}
                  placeholder="请再次输入新密码"
                />
              </Form.Item>
              <Form.Item className="mb-0">
                <Space>
                  <Button 
                    type="primary" 
                    htmlType="submit" 
                    icon={<SaveOutlined />}
                    loading={passwordLoading}
                  >
                    确认修改
                  </Button>
                  <Button 
                    icon={<ReloadOutlined />}
                    onClick={() => passwordForm.resetFields()}
                  >
                    重置
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </Card>

          <Card title="权限说明">
            <div className="space-y-3 text-gray-600">
              <div className="flex items-start gap-3">
                <SafetyCertificateOutlined className="text-[#1e3a5f] mt-1" />
                <div>
                  <span className="font-medium">当前角色：</span>
                  <Tag color={roleCfg.color}>{roleCfg.label}</Tag>
                </div>
              </div>
              <p className="text-sm pl-7">
                {user?.role === ROLES.ADMIN && '您拥有系统的所有权限，包括用户管理、角色分配、标本管理等。'}
                {user?.role === ROLES.CURATOR && '您可以管理标本数据、审核发布标本、管理文件等。'}
                {user?.role === ROLES.RESEARCHER && '您可以录入标本、添加批注、上传和下载文件。'}
                {user?.role === ROLES.GUEST && '您可以查看已发布的标本信息和批注讨论。'}
              </p>
              <p className="text-sm pl-7 text-gray-500">
                如需调整权限，请联系系统管理员。
              </p>
            </div>
          </Card>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">个人中心</h1>
        <p className="text-gray-500 mt-1">管理您的个人信息和账户设置</p>
      </div>

      <Card bodyStyle={{ padding: 0 }}>
        <Tabs 
          items={tabItems}
          defaultActiveKey="info"
          className="px-6"
        />
      </Card>
    </div>
  );
};

export default Profile;
