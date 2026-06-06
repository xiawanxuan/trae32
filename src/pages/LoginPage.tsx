import React, { useState } from 'react';
import { Form, Input, Button, Card, Typography, Alert, Tabs } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, IdcardOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '@/store/authStore';
import { LoginRequest } from '@shared/types';

const { Title, Text } = Typography;

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, register, loading, error, clearError } = useAuthStore();
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleLogin = async (values: LoginRequest) => {
    try {
      await login(values);
      navigate('/dashboard');
    } catch (err) {
    }
  };

  const handleRegister = async (values: { username: string; email: string; password: string; name: string; confirmPassword: string }) => {
    try {
      await register({
        username: values.username,
        email: values.email,
        password: values.password,
        name: values.name,
      });
      setSuccessMsg('注册成功！请使用账号登录');
      setActiveTab('login');
      setTimeout(() => setSuccessMsg(null), 3000);
    } catch (err) {
    }
  };

  const handleTabChange = (key: string) => {
    setActiveTab(key as 'login' | 'register');
    clearError();
    setSuccessMsg(null);
  };

  const loginForm = (
    <Form
      name="login"
      layout="vertical"
      onFinish={handleLogin}
      autoComplete="off"
      size="large"
    >
      <Form.Item
        name="username"
        label="用户名"
        rules={[{ required: true, message: '请输入用户名' }]}
      >
        <Input prefix={<UserOutlined />} placeholder="请输入用户名" />
      </Form.Item>

      <Form.Item
        name="password"
        label="密码"
        rules={[{ required: true, message: '请输入密码' }]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" />
      </Form.Item>

      <Form.Item>
        <Button 
          type="primary" 
          htmlType="submit" 
          loading={loading}
          block
          size="large"
          style={{ 
            height: 44,
            background: 'linear-gradient(135deg, #1e3a5f 0%, #2d6a4f 100%)',
            border: 'none',
            fontWeight: 600,
          }}
        >
          登录
        </Button>
      </Form.Item>
    </Form>
  );

  const registerForm = (
    <Form
      name="register"
      layout="vertical"
      onFinish={handleRegister}
      autoComplete="off"
      size="large"
    >
      <Form.Item
        name="name"
        label="姓名"
        rules={[
          { required: true, message: '请输入姓名' },
          { min: 2, max: 50, message: '姓名长度在2-50个字符' },
        ]}
      >
        <Input prefix={<IdcardOutlined />} placeholder="请输入真实姓名" />
      </Form.Item>

      <Form.Item
        name="username"
        label="用户名"
        rules={[
          { required: true, message: '请输入用户名' },
          { min: 4, max: 20, message: '用户名长度在4-20个字符' },
          { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含字母、数字和下划线' },
        ]}
      >
        <Input prefix={<UserOutlined />} placeholder="请输入用户名" />
      </Form.Item>

      <Form.Item
        name="email"
        label="邮箱"
        rules={[
          { required: true, message: '请输入邮箱' },
          { type: 'email', message: '请输入有效的邮箱地址' },
        ]}
      >
        <Input prefix={<MailOutlined />} placeholder="请输入邮箱" />
      </Form.Item>

      <Form.Item
        name="password"
        label="密码"
        rules={[
          { required: true, message: '请输入密码' },
          { min: 6, max: 32, message: '密码长度在6-32个字符' },
        ]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" />
      </Form.Item>

      <Form.Item
        name="confirmPassword"
        label="确认密码"
        dependencies={['password']}
        rules={[
          { required: true, message: '请确认密码' },
          ({ getFieldValue }) => ({
            validator(_, value) {
              if (!value || getFieldValue('password') === value) {
                return Promise.resolve();
              }
              return Promise.reject(new Error('两次输入的密码不一致'));
            },
          }),
        ]}
      >
        <Input.Password prefix={<LockOutlined />} placeholder="请再次输入密码" />
      </Form.Item>

      <Form.Item>
        <Button 
          type="primary" 
          htmlType="submit" 
          loading={loading}
          block
          size="large"
          style={{ 
            height: 44,
            background: 'linear-gradient(135deg, #2d6a4f 0%, #1e3a5f 100%)',
            border: 'none',
            fontWeight: 600,
          }}
        >
          注册
        </Button>
      </Form.Item>
    </Form>
  );

  return (
    <div 
      className="min-h-screen flex items-center justify-center p-4"
      style={{
        background: 'linear-gradient(135deg, #1e3a5f 0%, #0f2744 50%, #2d6a4f 100%)',
      }}
    >
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-96 h-96 bg-[#2d6a4f]/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-[#e85d04]/10 rounded-full blur-3xl" />
      </div>
      
      <Card 
        className="w-full max-w-md relative z-10"
        style={{
          borderRadius: 16,
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }}
      >
        <div className="text-center mb-8">
          <div 
            className="w-20 h-20 mx-auto mb-4 rounded-2xl flex items-center justify-center text-white text-2xl font-bold"
            style={{
              background: 'linear-gradient(135deg, #1e3a5f 0%, #2d6a4f 100%)',
              boxShadow: '0 8px 24px rgba(30, 58, 95, 0.3)',
            }}
          >
            标本
          </div>
          <Title level={2} className="!mb-1 !text-[#1e3a5f]">
            标本元数据协作系统
          </Title>
          <Text type="secondary">
            跨地域协作 · 智能标注 · 高效管理
          </Text>
        </div>

        {error && (
          <Alert 
            message={error} 
            type="error" 
            showIcon 
            className="mb-4"
            closable
            onClose={clearError}
          />
        )}
        
        {successMsg && (
          <Alert 
            message={successMsg} 
            type="success" 
            showIcon 
            className="mb-4"
          />
        )}

        <Tabs
          activeKey={activeTab}
          onChange={handleTabChange}
          centered
          items={[
            { key: 'login', label: '登录' },
            { key: 'register', label: '注册' },
          ]}
        />

        {activeTab === 'login' ? loginForm : registerForm}

        <div className="mt-6 pt-4 border-t border-gray-100">
          <Text type="secondary" className="text-xs">
            <div className="mb-1">测试账号：</div>
            <div>• 系统管理员：admin / admin123</div>
            <div>• 标本管理员：curator / curator123</div>
            <div>• 研究员：researcher / researcher123</div>
          </Text>
        </div>
      </Card>
    </div>
  );
};

export default LoginPage;
