import React, { useEffect, useState } from 'react';
import { 
  Table, 
  Button, 
  Input, 
  Select, 
  Space, 
  Tag, 
  Modal, 
  Form, 
  DatePicker,
  Card,
  Row,
  Col,
  message,
  Popconfirm,
  Empty,
  Spin
} from 'antd';
import { 
  PlusOutlined, 
  SearchOutlined, 
  EditOutlined, 
  DeleteOutlined,
  EyeOutlined,
  FilterOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/appStore';
import useAuthStore from '@/store/authStore';
import { Specimen, SpecimenQueryParams, SPECIMEN_STATUS, ROLES } from '@shared/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const { RangePicker } = DatePicker;
const { Option } = Select;

const SpecimenList: React.FC = () => {
  const navigate = useNavigate();
  const { 
    specimens, 
    specimensTotal, 
    specimensLoading, 
    fetchSpecimens, 
    createSpecimen,
    deleteSpecimen 
  } = useAppStore();
  const { isCurator, isResearcher } = useAuthStore();
  
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 });
  const [filters, setFilters] = useState<SpecimenQueryParams>({});

  useEffect(() => {
    loadData();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadData = () => {
    fetchSpecimens({
      ...filters,
      page: pagination.current,
      pageSize: pagination.pageSize,
    });
  };

  const handleSearch = (values: any) => {
    const newFilters: SpecimenQueryParams = {};
    if (values.keyword) newFilters.keyword = values.keyword;
    if (values.status) newFilters.status = values.status;
    if (values.category) newFilters.category = values.category;
    if (values.dateRange && values.dateRange.length === 2) {
      newFilters.startDate = values.dateRange[0].format('YYYY-MM-DD');
      newFilters.endDate = values.dateRange[1].format('YYYY-MM-DD');
    }
    setFilters(newFilters);
    setPagination({ ...pagination, current: 1 });
  };

  const handleReset = () => {
    form.resetFields();
    setFilters({});
    setPagination({ ...pagination, current: 1 });
  };

  const handleCreateSpecimen = async (values: any) => {
    try {
      const specimen = await createSpecimen({
        ...values,
        collectionDate: values.collectionDate?.format('YYYY-MM-DD'),
        collectionLocation: {
          country: values.country,
          province: values.province,
          city: values.city,
          latitude: values.latitude ? parseFloat(values.latitude) : undefined,
          longitude: values.longitude ? parseFloat(values.longitude) : undefined,
        },
        taxonomy: {
          kingdom: values.kingdom,
          phylum: values.phylum,
          class: values.class,
          order: values.order,
          family: values.family,
          genus: values.genus,
          species: values.species,
        },
        identification: {
          identifiedBy: values.identifiedBy,
          dateIdentified: values.dateIdentified?.format('YYYY-MM-DD'),
          identificationMethod: values.identificationMethod,
          confidence: values.confidence,
        },
      });
      message.success('标本创建成功');
      setIsModalVisible(false);
      form.resetFields();
      navigate(`/specimens/${specimen.id}`);
    } catch (error: any) {
      message.error(error.message || '创建失败');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteSpecimen(id);
      message.success('删除成功');
      loadData();
    } catch (error: any) {
      message.error(error.message || '删除失败');
    }
  };

  const getStatusTag = (status: Specimen['status']) => {
    const statusMap: Record<string, { color: string; label: string }> = {
      draft: { color: 'default', label: '草稿' },
      pending: { color: 'warning', label: '待审核' },
      approved: { color: 'success', label: '已发布' },
      archived: { color: 'default', label: '已归档' },
    };
    const cfg = statusMap[status] || statusMap.draft;
    return <Tag color={cfg.color}>{cfg.label}</Tag>;
  };

  const columns = [
    {
      title: '标本编号',
      dataIndex: 'catalogNumber',
      key: 'catalogNumber',
      width: 140,
      fixed: 'left' as const,
      render: (text: string) => (
        <span className="font-mono font-medium text-[#1e3a5f]">{text}</span>
      ),
    },
    {
      title: '学名',
      dataIndex: 'scientificName',
      key: 'scientificName',
      width: 180,
      ellipsis: true,
    },
    {
      title: '中文名',
      dataIndex: 'commonName',
      key: 'commonName',
      width: 120,
      ellipsis: true,
    },
    {
      title: '科',
      dataIndex: ['taxonomy', 'family'],
      key: 'family',
      width: 120,
      render: (text: string) => text || '-',
    },
    {
      title: '采集地',
      dataIndex: ['collectionLocation', 'city'],
      key: 'collectionLocation',
      width: 120,
      render: (text: string, record: Specimen) => {
        const loc = record.collectionLocation;
        if (!loc) return '-';
        return [loc.province, loc.city].filter(Boolean).join(' · ') || '-';
      },
    },
    {
      title: '采集日期',
      dataIndex: 'collectionDate',
      key: 'collectionDate',
      width: 120,
      render: (date: string) => date || '-',
    },
    {
      title: '鉴定人',
      dataIndex: ['identification', 'identifiedBy'],
      key: 'identifiedBy',
      width: 100,
      render: (text: string) => text || '-',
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
      width: 160,
      render: (date: string) => 
        format(new Date(date), 'yyyy-MM-dd HH:mm', { locale: zhCN }),
    },
    {
      title: '操作',
      key: 'action',
      fixed: 'right' as const,
      width: 160,
      render: (_: any, record: Specimen) => (
        <Space size="small">
          <Button 
            type="link" 
            size="small" 
            icon={<EyeOutlined />}
            onClick={() => navigate(`/specimens/${record.id}`)}
          >
            查看
          </Button>
          {isResearcher() && (
            <Button 
              type="link" 
              size="small" 
              icon={<EditOutlined />}
              onClick={() => navigate(`/specimens/${record.id}`)}
            >
              编辑
            </Button>
          )}
          {isCurator() && (
            <Popconfirm
              title="确定要删除这个标本吗？"
              description="删除后数据将无法恢复"
              onConfirm={() => handleDelete(record.id)}
              okText="删除"
              cancelText="取消"
              okButtonProps={{ danger: true }}
            >
              <Button 
                type="link" 
                size="small" 
                danger
                icon={<DeleteOutlined />}
              >
                删除
              </Button>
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
          <h1 className="text-2xl font-bold text-gray-800">标本管理</h1>
          <p className="text-gray-500 mt-1">管理和查询标本元数据</p>
        </div>
        {isResearcher() && (
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            size="large"
            onClick={() => setIsModalVisible(true)}
          >
            录入标本
          </Button>
        )}
      </div>

      <Card>
        <Form
          form={form}
          layout="inline"
          onFinish={handleSearch}
          className="flex flex-wrap gap-4"
        >
          <Form.Item name="keyword">
            <Input 
              placeholder="搜索编号/名称/学名" 
              prefix={<SearchOutlined />}
              style={{ width: 240 }}
              allowClear
            />
          </Form.Item>
          <Form.Item name="status">
            <Select 
              placeholder="选择状态" 
              style={{ width: 140 }}
              allowClear
            >
              {Object.entries(SPECIMEN_STATUS).map(([value, label]) => (
                <Option key={value} value={value}>{label}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="category">
            <Select 
              placeholder="标本分类" 
              style={{ width: 140 }}
              allowClear
            >
              <Option value="植物">植物</Option>
              <Option value="动物">动物</Option>
              <Option value="昆虫">昆虫</Option>
              <Option value="微生物">微生物</Option>
              <Option value="化石">化石</Option>
            </Select>
          </Form.Item>
          <Form.Item name="dateRange">
            <RangePicker style={{ width: 260 }} />
          </Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" icon={<FilterOutlined />}>
              筛选
            </Button>
            <Button onClick={handleReset} icon={<ReloadOutlined />}>
              重置
            </Button>
          </Space>
        </Form>
      </Card>

      <Card bodyStyle={{ padding: 0 }}>
        <Spin spinning={specimensLoading}>
          <Table
            columns={columns}
            dataSource={specimens}
            rowKey="id"
            scroll={{ x: 1300 }}
            pagination={{
              ...pagination,
              total: specimensTotal,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条记录`,
              onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
            }}
            locale={{
              emptyText: <Empty description="暂无标本数据" />,
            }}
          />
        </Spin>
      </Card>

      <Modal
        title="录入标本元数据"
        open={isModalVisible}
        onCancel={() => {
          setIsModalVisible(false);
          form.resetFields();
        }}
        footer={null}
        width={700}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreateSpecimen}
          className="mt-4"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="catalogNumber"
                label="标本编号"
                rules={[{ required: true, message: '请输入标本编号' }]}
              >
                <Input placeholder="请输入标本编号" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="scientificName"
                label="学名"
                rules={[{ required: true, message: '请输入学名' }]}
              >
                <Input placeholder="如：Rosa chinensis" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="commonName"
                label="中文名"
                rules={[{ required: true, message: '请输入中文名' }]}
              >
                <Input placeholder="如：月季" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="category"
                label="标本分类"
                rules={[{ required: true, message: '请选择标本分类' }]}
              >
                <Select placeholder="请选择">
                  <Option value="植物">植物</Option>
                  <Option value="动物">动物</Option>
                  <Option value="昆虫">昆虫</Option>
                  <Option value="微生物">微生物</Option>
                  <Option value="化石">化石</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <div className="font-medium text-gray-700 mb-3 mt-4">采集信息</div>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="collectionDate"
                label="采集日期"
                rules={[{ required: true, message: '请选择采集日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="collectedBy"
                label="采集人"
                rules={[{ required: true, message: '请输入采集人' }]}
              >
                <Input placeholder="请输入采集人姓名" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="country"
                label="国家"
                rules={[{ required: true, message: '请输入国家' }]}
              >
                <Input placeholder="中国" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="province"
                label="省份"
                rules={[{ required: true, message: '请输入省份' }]}
              >
                <Input placeholder="如：云南省" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="city"
                label="城市"
              >
                <Input placeholder="如：昆明市" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="latitude"
                label="纬度"
              >
                <Input placeholder="如：25.0389" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="longitude"
                label="经度"
              >
                <Input placeholder="如：102.7183" />
              </Form.Item>
            </Col>
          </Row>

          <div className="font-medium text-gray-700 mb-3 mt-4">分类信息</div>
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="kingdom" label="界">
                <Input placeholder="植物界" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="phylum" label="门">
                <Input placeholder="被子植物门" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="class" label="纲">
                <Input placeholder="双子叶植物纲" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="order" label="目">
                <Input placeholder="蔷薇目" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="family" label="科">
                <Input placeholder="蔷薇科" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="genus" label="属">
                <Input placeholder="蔷薇属" />
              </Form.Item>
            </Col>
          </Row>

          <div className="font-medium text-gray-700 mb-3 mt-4">鉴定信息</div>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="identifiedBy"
                label="鉴定人"
              >
                <Input placeholder="请输入鉴定人" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="dateIdentified"
                label="鉴定日期"
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="identificationMethod"
                label="鉴定方法"
              >
                <Input placeholder="形态鉴定 / DNA测序" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="confidence"
                label="置信度"
              >
                <Select placeholder="请选择">
                  <Option value="high">高</Option>
                  <Option value="medium">中</Option>
                  <Option value="low">低</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea rows={3} placeholder="请输入标本描述信息" />
          </Form.Item>

          <Form.Item className="text-right mb-0">
            <Space>
              <Button onClick={() => setIsModalVisible(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={specimensLoading}>
                创建标本
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default SpecimenList;
