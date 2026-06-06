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
  Upload,
  Progress,
  message,
  Popconfirm,
  Empty,
  Spin,
  Row,
  Col,
  Statistic,
  Tooltip,
  Dropdown,
  MenuProps
} from 'antd';
import { 
  UploadOutlined, 
  SearchOutlined, 
  FilterOutlined,
  ReloadOutlined,
  DownloadOutlined,
  DeleteOutlined,
  LinkOutlined,
  ScissorOutlined,
  FolderOutlined,
  FileTextOutlined,
  MoreOutlined,
  CloudServerOutlined
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import useAppStore from '@/store/appStore';
import useAuthStore from '@/store/authStore';
import { fileAPI, specimenAPI } from '@/services/api';
import { FileItem, Specimen } from '@shared/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const { Option } = Select;

const FileManager: React.FC = () => {
  const navigate = useNavigate();
  const { files, filesTotal, filesLoading, fetchFiles, deleteFile, uploadFile } = useAppStore();
  const { isCurator, isResearcher } = useAuthStore();
  
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [pagination, setPagination] = useState({ current: 1, pageSize: 12 });
  const [filters, setFilters] = useState<any>({});
  const [linkModalVisible, setLinkModalVisible] = useState(false);
  const [selectedFile, setSelectedFile] = useState<FileItem | null>(null);
  const [specimens, setSpecimens] = useState<Specimen[]>([]);
  const [stats, setStats] = useState<{ totalFiles: number; totalSize: number } | null>(null);
  const [keyword, setKeyword] = useState('');
  const [mimeType, setMimeType] = useState<string>('');
  const [searchKeyword, setSearchKeyword] = useState('');

  useEffect(() => {
    loadData();
    loadStats();
  }, [pagination.current, pagination.pageSize, filters]);

  const loadData = () => {
    fetchFiles({
      ...filters,
      page: pagination.current,
      pageSize: pagination.pageSize,
      keyword: searchKeyword,
      mimeType: mimeType || undefined,
    });
  };

  const loadStats = async () => {
    try {
      const data = await fileAPI.getStorageStats();
      setStats(data);
    } catch (error) {
      console.error('Load stats error:', error);
    }
  };

  const handleFileUpload = async (file: File) => {
    const uploadId = `${Date.now()}-${file.name}`;
    try {
      await uploadFile(file, undefined, (percent) => {
        setUploadProgress(prev => ({ ...prev, [uploadId]: percent }));
      });
      setUploadProgress(prev => {
        const next = { ...prev };
        delete next[uploadId];
        return next;
      });
      message.success('文件上传成功');
      loadData();
      loadStats();
    } catch (error: any) {
      message.error(error.message || '上传失败');
    }
    return false;
  };

  const handleDownload = (file: FileItem) => {
    fileAPI.downloadFile(file.id);
  };

  const handleDelete = async (fileId: string) => {
    try {
      await deleteFile(fileId);
      message.success('文件已删除');
      loadData();
      loadStats();
    } catch (error: any) {
      message.error(error.message || '删除失败');
    }
  };

  const handleLink = async (specimenId: string) => {
    if (!selectedFile) return;
    try {
      await fileAPI.linkFileToSpecimen(selectedFile.id, specimenId);
      setLinkModalVisible(false);
      setSelectedFile(null);
      message.success('关联成功');
      loadData();
    } catch (error: any) {
      message.error(error.message || '关联失败');
    }
  };

  const handleUnlink = async (fileId: string) => {
    try {
      await fileAPI.unlinkFileFromSpecimen(fileId);
      message.success('已取消关联');
      loadData();
    } catch (error: any) {
      message.error(error.message || '操作失败');
    }
  };

  const openLinkModal = async (file: FileItem) => {
    setSelectedFile(file);
    try {
      const res = await specimenAPI.getSpecimens({ pageSize: 100 });
      setSpecimens(res.items);
      setLinkModalVisible(true);
    } catch (error) {
      console.error('Load specimens error:', error);
    }
  };

  const handleSearch = () => {
    setFilters({ keyword: searchKeyword, mimeType: mimeType || undefined });
    setPagination({ ...pagination, current: 1 });
  };

  const handleReset = () => {
    setSearchKeyword('');
    setMimeType('');
    setKeyword('');
    setFilters({});
    setPagination({ ...pagination, current: 1 });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎬';
    if (mimeType.startsWith('audio/')) return '🎵';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word') || mimeType.includes('doc')) return '📝';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return '📊';
    if (mimeType.includes('zip') || mimeType.includes('rar')) return '📦';
    return '📎';
  };

  const getFileTypeColor = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return '#2d6a4f';
    if (mimeType.startsWith('video/')) return '#6a4c93';
    if (mimeType.startsWith('audio/')) return '#e85d04';
    if (mimeType.includes('pdf')) return '#d62828';
    if (mimeType.includes('word') || mimeType.includes('doc')) return '#1e3a5f';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return '#2d6a4f';
    return '#64748b';
  };

  const columns = [
    {
      title: '文件',
      dataIndex: 'originalName',
      key: 'originalName',
      render: (text: string, record: FileItem) => (
        <div className="flex items-center gap-3">
          <span 
            className="text-2xl"
            title={record.mimeType}
          >
            {getFileIcon(record.mimeType)}
          </span>
          <div>
            <div className="font-medium text-gray-800">{text}</div>
            <div className="text-xs text-gray-500">{record.mimeType}</div>
          </div>
        </div>
      ),
    },
    {
      title: '大小',
      dataIndex: 'size',
      key: 'size',
      width: 120,
      render: (size: number) => formatFileSize(size),
      sorter: (a: FileItem, b: FileItem) => a.size - b.size,
    },
    {
      title: '关联标本',
      dataIndex: 'specimen',
      key: 'specimen',
      width: 180,
      render: (specimen: any, record: FileItem) => (
        specimen ? (
          <Tag 
            color="blue"
            className="cursor-pointer"
            onClick={() => navigate(`/specimens/${specimen.id}`)}
          >
            {specimen.catalogNumber}
          </Tag>
        ) : (
          <Tag color="default">未关联</Tag>
        )
      ),
    },
    {
      title: '上传者',
      dataIndex: ['uploadedBy', 'name'],
      key: 'uploadedBy',
      width: 120,
    },
    {
      title: '上传时间',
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
      width: 180,
      render: (_: any, record: FileItem) => (
        <Space size="small">
          <Tooltip title="下载">
            <Button 
              type="text" 
              size="small" 
              icon={<DownloadOutlined />}
              onClick={() => handleDownload(record)}
            />
          </Tooltip>
          {isResearcher() && (
            record.specimenId ? (
              <Tooltip title="取消关联">
                <Button 
                  type="text" 
                  size="small" 
                  icon={<ScissorOutlined />}
                  onClick={() => handleUnlink(record.id)}
                />
              </Tooltip>
            ) : (
              <Tooltip title="关联标本">
                <Button 
                  type="text" 
                  size="small" 
                  icon={<LinkOutlined />}
                  onClick={() => openLinkModal(record)}
                />
              </Tooltip>
            )
          )}
          {isCurator() && (
            <Popconfirm
              title="确定要删除这个文件吗？"
              description="删除后数据将无法恢复"
              onConfirm={() => handleDelete(record.id)}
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
          <h1 className="text-2xl font-bold text-gray-800">文件管理</h1>
          <p className="text-gray-500 mt-1">管理和关联标本相关文件</p>
        </div>
        {isResearcher() && (
          <Upload
            beforeUpload={handleFileUpload}
            showUploadList={false}
            multiple
          >
            <Button 
              type="primary" 
              icon={<UploadOutlined />}
              size="large"
            >
              上传文件
            </Button>
          </Upload>
        )}
      </div>

      {Object.keys(uploadProgress).length > 0 && (
        <Card size="small">
          <div className="space-y-3">
            {Object.entries(uploadProgress).map(([id, percent]) => (
              <div key={id}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">上传中...</span>
                  <span className="text-[#2d6a4f]">{percent}%</span>
                </div>
                <Progress percent={percent} status="active" size="small" />
              </div>
            ))}
          </div>
        </Card>
      )}

      <Row gutter={[16, 16]}>
        <Col xs={12} md={8}>
          <Card className="card-hover">
            <Statistic
              title="文件总数"
              value={stats?.totalFiles || 0}
              prefix={<FileTextOutlined className="text-[#1e3a5f]" />}
              valueStyle={{ color: '#1e3a5f' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card className="card-hover">
            <Statistic
              title="已用存储空间"
              value={stats ? parseFloat((stats.totalSize / (1024 * 1024)).toFixed(2)) : 0}
              suffix="MB"
              prefix={<CloudServerOutlined className="text-[#2d6a4f]" />}
              valueStyle={{ color: '#2d6a4f' }}
            />
          </Card>
        </Col>
        <Col xs={12} md={8}>
          <Card className="card-hover">
            <Statistic
              title="已关联文件"
              value={files.filter(f => f.specimenId).length}
              prefix={<LinkOutlined className="text-[#e85d04]" />}
              valueStyle={{ color: '#e85d04' }}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <div className="flex flex-wrap gap-4 items-center">
          <Input
            placeholder="搜索文件名"
            prefix={<SearchOutlined />}
            style={{ width: 240 }}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={handleSearch}
            allowClear
          />
          <Select
            placeholder="文件类型"
            style={{ width: 160 }}
            value={mimeType || undefined}
            onChange={setMimeType}
            allowClear
          >
            <Option value="image">图片</Option>
            <Option value="video">视频</Option>
            <Option value="audio">音频</Option>
            <Option value="application/pdf">PDF文档</Option>
            <Option value="application/msword">Word文档</Option>
            <Option value="application/vnd">Excel表格</Option>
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
        <Spin spinning={filesLoading}>
          <Table
            columns={columns}
            dataSource={files}
            rowKey="id"
            scroll={{ x: 900 }}
            pagination={{
              ...pagination,
              total: filesTotal,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 个文件`,
              onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
            }}
            locale={{
              emptyText: (
                <Empty 
                  description={
                    <div className="text-gray-500">
                      <FolderOutlined className="text-4xl mb-2 text-gray-300" />
                      <p>暂无文件</p>
                      {isResearcher() && <p className="text-sm">点击右上角上传文件</p>}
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
            style={{ background: 'linear-gradient(135deg, #6a4c93 0%, #1e3a5f 100%)' }}
          >
            📁
          </div>
          <div>
            <h3 className="font-medium text-gray-800 mb-1">文件存储说明</h3>
            <div className="text-gray-600 text-sm space-y-1">
              <p>• 支持所有常见格式：图片、视频、音频、文档、数据文件等</p>
              <p>• 单个文件最大支持 50MB</p>
              <p>• 文件可关联到一个或多个标本，方便统一管理</p>
              <p>• 系统自动生成唯一文件名，避免冲突</p>
              <p>• 所有文件操作均有权限控制，确保数据安全</p>
            </div>
          </div>
        </div>
      </Card>

      <Modal
        title={
          <div className="flex items-center gap-3">
            <span>{getFileIcon(selectedFile?.mimeType || '')}</span>
            <span>关联标本 - {selectedFile?.originalName}</span>
          </div>
        }
        open={linkModalVisible}
        onCancel={() => {
          setLinkModalVisible(false);
          setSelectedFile(null);
        }}
        footer={null}
        width={500}
      >
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {specimens.length > 0 ? (
            specimens.map((specimen) => (
              <div 
                key={specimen.id}
                className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                  selectedFile?.specimenId === specimen.id 
                    ? 'bg-[#1e3a5f]/10 border border-[#1e3a5f]/30' 
                    : 'hover:bg-gray-50'
                }`}
                onClick={() => handleLink(specimen.id)}
              >
                <FileTextOutlined className="text-[#1e3a5f]" />
                <div className="flex-1">
                  <div className="font-medium">
                    <span className="font-mono text-[#1e3a5f]">{specimen.catalogNumber}</span>
                    <span className="mx-2">-</span>
                    <span>{specimen.scientificName}</span>
                  </div>
                  <div className="text-xs text-gray-500">{specimen.commonName}</div>
                </div>
                {selectedFile?.specimenId === specimen.id && (
                  <Tag color="green">已关联</Tag>
                )}
              </div>
            ))
          ) : (
            <Empty description="暂无可关联的标本" />
          )}
        </div>
      </Modal>
    </div>
  );
};

export default FileManager;
