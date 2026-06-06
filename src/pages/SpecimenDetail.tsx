import React, { useEffect, useState, useRef } from 'react';
import { 
  Card, 
  Button, 
  Tag, 
  Row, 
  Col, 
  Descriptions, 
  Space, 
  Divider,
  Tabs,
  Input,
  Form,
  List,
  Avatar,
  Tooltip,
  message,
  Dropdown,
  MenuProps,
  Upload,
  Progress,
  Empty,
  Spin,
  Popconfirm,
  Modal,
  Select,
  Badge
} from 'antd';
import { 
  ArrowLeftOutlined, 
  EditOutlined, 
  MessageOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  SendOutlined,
  UploadOutlined,
  DownloadOutlined,
  DeleteOutlined,
  LinkOutlined,
  ScissorOutlined,
  MoreOutlined,
  FileTextOutlined,
  PaperClipOutlined,
  UserOutlined
} from '@ant-design/icons';
import { useParams, useNavigate } from 'react-router-dom';
import useAppStore from '@/store/appStore';
import useAuthStore from '@/store/authStore';
import socketService from '@/services/socket';
import { fileAPI } from '@/services/api';
import { 
  Specimen, 
  Annotation, 
  AnnotationReply, 
  FileItem,
  SPECIMEN_STATUS,
  ANNOTATION_STATUS,
  ROLES
} from '@shared/types';
import { format } from 'date-fns';
import { zhCN } from 'date-fns/locale';

const { TextArea } = Input;
const { Option } = Select;

const SpecimenDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { 
    currentSpecimen, 
    currentSpecimenLoading, 
    fetchSpecimen, 
    clearCurrentSpecimen,
    updateSpecimen,
    updateSpecimenStatus,
    annotations,
    annotationsLoading,
    fetchAnnotations,
    createAnnotation,
    addReply,
    updateAnnotationStatus,
    uploadFile,
    files,
    fetchFiles,
    deleteFile,
    onlineUsers
  } = useAppStore();
  const { user, isCurator, isResearcher, isAdmin } = useAuthStore();
  
  const [annotationForm] = Form.useForm();
  const [replyForm] = Form.useForm();
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editForm] = Form.useForm();
  const [linkModalVisible, setLinkModalVisible] = useState(false);
  const [allFiles, setAllFiles] = useState<FileItem[]>([]);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const typingTimeoutRef = useRef<Record<string, NodeJS.Timeout>>({});
  const isMountedRef = useRef(true);
  const currentSpecimenIdRef = useRef<string | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    currentSpecimenIdRef.current = id || null;

    if (id) {
      fetchSpecimen(id);
      fetchAnnotations(id);
      fetchFiles({ specimenId: id });
      socketService.joinSpecimen(id);
    }
    
    return () => {
      isMountedRef.current = false;
      
      Object.values(typingTimeoutRef.current).forEach(timer => {
        if (timer) clearTimeout(timer);
      });
      typingTimeoutRef.current = {};
      
      if (currentSpecimenIdRef.current) {
        socketService.leaveSpecimen(currentSpecimenIdRef.current);
      }
      currentSpecimenIdRef.current = null;
      
      clearCurrentSpecimen();
    };
  }, [id]);

  useEffect(() => {
    const unregisterTyping = socketService.onUserTyping((data) => {
      if (!isMountedRef.current) return;
      if (data.userId !== user?.id) return;
      if (data.specimenId !== currentSpecimenIdRef.current) return;
      
      setTypingUsers(prev => new Set([...prev, data.annotationId]));
      if (typingTimeoutRef.current[data.annotationId]) {
        clearTimeout(typingTimeoutRef.current[data.annotationId]);
      }
      typingTimeoutRef.current[data.annotationId] = setTimeout(() => {
        if (isMountedRef.current) {
          setTypingUsers(prev => {
            const next = new Set(prev);
            next.delete(data.annotationId);
            return next;
          });
        }
      }, 3000);
    });

    return unregisterTyping;
  }, [user?.id]);

  const getStatusTag = (status: Specimen['status']) => {
    const statusMap: Record<string, { color: string; label: string; icon: React.ReactNode }> = {
      draft: { color: 'default', label: '草稿', icon: <EditOutlined /> },
      pending: { color: 'warning', label: '待审核', icon: <ClockCircleOutlined /> },
      approved: { color: 'success', label: '已发布', icon: <CheckCircleOutlined /> },
      archived: { color: 'default', label: '已归档', icon: <ClockCircleOutlined /> },
    };
    const cfg = statusMap[status] || statusMap.draft;
    return (
      <Tag color={cfg.color} icon={cfg.icon}>
        {cfg.label}
      </Tag>
    );
  };

  const getAnnotationStatusTag = (status: Annotation['status']) => {
    const statusMap: Record<string, { color: string; label: string }> = {
      open: { color: 'processing', label: '进行中' },
      resolved: { color: 'success', label: '已解决' },
      closed: { color: 'default', label: '已关闭' },
    };
    const cfg = statusMap[status] || statusMap.open;
    return <Tag color={cfg.color}>{cfg.label}</Tag>;
  };

  const handleCreateAnnotation = async (values: any) => {
    if (!id) return;
    try {
      await createAnnotation(id, {
        content: values.content,
        priority: values.priority || 'normal',
      });
      annotationForm.resetFields();
      message.success('批注已添加');
    } catch (error: any) {
      message.error(error.message || '添加失败');
    }
  };

  const handleAddReply = async (annotationId: string, values: any) => {
    try {
      await addReply(annotationId, {
        content: values[`reply-${annotationId}`],
      });
      replyForm.resetFields();
      setReplyingTo(null);
    } catch (error: any) {
      message.error(error.message || '回复失败');
    }
  };

  const handleFileUpload = async (file: File) => {
    if (!id) return false;
    const uploadId = `${Date.now()}-${file.name}`;
    try {
      await uploadFile(file, id, (percent) => {
        setUploadProgress(prev => ({ ...prev, [uploadId]: percent }));
      });
      setUploadProgress(prev => {
        const next = { ...prev };
        delete next[uploadId];
        return next;
      });
      message.success('文件上传成功');
    } catch (error: any) {
      message.error(error.message || '上传失败');
    }
    return false;
  };

  const handleDownload = (file: FileItem) => {
    fileAPI.downloadFile(file.id);
  };

  const handleDeleteFile = async (fileId: string) => {
    try {
      await deleteFile(fileId);
      message.success('文件已删除');
    } catch (error: any) {
      message.error(error.message || '删除失败');
    }
  };

  const handleStatusChange = async (status: Specimen['status']) => {
    if (!id) return;
    try {
      await updateSpecimenStatus(id, status);
      setStatusModalVisible(false);
      message.success('状态已更新');
    } catch (error: any) {
      message.error(error.message || '更新失败');
    }
  };

  const handleAnnotationStatusChange = async (annotationId: string, status: Annotation['status']) => {
    try {
      await updateAnnotationStatus(annotationId, status);
      message.success('状态已更新');
    } catch (error: any) {
      message.error(error.message || '更新失败');
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return '🖼️';
    if (mimeType.startsWith('video/')) return '🎬';
    if (mimeType.startsWith('audio/')) return '🎵';
    if (mimeType.includes('pdf')) return '📄';
    if (mimeType.includes('word') || mimeType.includes('doc')) return '📝';
    if (mimeType.includes('sheet') || mimeType.includes('excel')) return '📊';
    return '📎';
  };

  const infoItems = currentSpecimen ? [
    {
      key: '1',
      label: '标本编号',
      children: <span className="font-mono text-[#1e3a5f]">{currentSpecimen.catalogNumber}</span>,
    },
    {
      key: '2',
      label: '学名',
      children: <em className="text-[#2d6a4f]">{currentSpecimen.scientificName}</em>,
    },
    {
      key: '3',
      label: '中文名',
      children: currentSpecimen.commonName,
    },
    {
      key: '4',
      label: '分类',
      children: currentSpecimen.category,
    },
    {
      key: '5',
      label: '状态',
      children: getStatusTag(currentSpecimen.status),
    },
    {
      key: '6',
      label: '采集人',
      children: currentSpecimen.collectedBy || '-',
    },
    {
      key: '7',
      label: '采集日期',
      children: currentSpecimen.collectionDate || '-',
    },
    {
      key: '8',
      label: '采集地',
      children: currentSpecimen.collectionLocation 
        ? [currentSpecimen.collectionLocation.country, currentSpecimen.collectionLocation.province, currentSpecimen.collectionLocation.city].filter(Boolean).join(' · ')
        : '-',
    },
    {
      key: '9',
      label: '经纬度',
      children: currentSpecimen.collectionLocation?.latitude && currentSpecimen.collectionLocation?.longitude
        ? `${currentSpecimen.collectionLocation.latitude}, ${currentSpecimen.collectionLocation.longitude}`
        : '-',
    },
    {
      key: '10',
      label: '鉴定人',
      children: currentSpecimen.identification?.identifiedBy || '-',
    },
    {
      key: '11',
      label: '鉴定日期',
      children: currentSpecimen.identification?.dateIdentified || '-',
    },
    {
      key: '12',
      label: '鉴定方法',
      children: currentSpecimen.identification?.identificationMethod || '-',
    },
  ] : [];

  const taxonomyItems = currentSpecimen?.taxonomy ? [
    { label: '界', value: currentSpecimen.taxonomy.kingdom },
    { label: '门', value: currentSpecimen.taxonomy.phylum },
    { label: '纲', value: currentSpecimen.taxonomy.class },
    { label: '目', value: currentSpecimen.taxonomy.order },
    { label: '科', value: currentSpecimen.taxonomy.family },
    { label: '属', value: currentSpecimen.taxonomy.genus },
    { label: '种', value: currentSpecimen.taxonomy.species },
  ].filter(item => item.value) : [];

  if (currentSpecimenLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  if (!currentSpecimen) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <Empty description="未找到该标本" />
        <Button onClick={() => navigate('/specimens')}>返回列表</Button>
      </div>
    );
  }

  const statusMenuItems: MenuProps['items'] = Object.entries(SPECIMEN_STATUS).map(([value, label]) => ({
    key: value,
    label: label,
    onClick: () => handleStatusChange(value as Specimen['status']),
  }));

  const tabItems = [
    {
      key: 'info',
      label: '基本信息',
      children: (
        <div className="space-y-6">
          <Card title="基本信息" size="small">
            <Descriptions items={infoItems} column={3} size="small" />
          </Card>
          
          {taxonomyItems.length > 0 && (
            <Card title="分类信息" size="small">
              <Row gutter={[16, 16]}>
                {taxonomyItems.map((item, index) => (
                  <Col xs={12} sm={8} md={6} lg={4} key={index}>
                    <div className="bg-gray-50 rounded-lg p-3 text-center">
                      <div className="text-xs text-gray-500 mb-1">{item.label}</div>
                      <div className="font-medium text-[#1e3a5f]">{item.value}</div>
                    </div>
                  </Col>
                ))}
              </Row>
            </Card>
          )}
          
          {currentSpecimen.description && (
            <Card title="描述信息" size="small">
              <p className="text-gray-700 whitespace-pre-wrap">{currentSpecimen.description}</p>
            </Card>
          )}
          
          <Card 
            title="管理操作" 
            size="small"
            extra={
              <Space>
                {isResearcher() && (
                  <Button 
                    icon={<EditOutlined />}
                    onClick={() => {
                      editForm.setFieldsValue(currentSpecimen);
                      setEditModalVisible(true);
                    }}
                  >
                    编辑信息
                  </Button>
                )}
                {isCurator() && (
                  <Dropdown menu={{ items: statusMenuItems }}>
                    <Button type="primary">
                      变更状态 <MoreOutlined />
                    </Button>
                  </Dropdown>
                )}
              </Space>
            }
          >
            <div className="text-gray-600 text-sm">
              创建时间：{format(new Date(currentSpecimen.createdAt), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
              <br />
              更新时间：{format(new Date(currentSpecimen.updatedAt), 'yyyy-MM-dd HH:mm:ss', { locale: zhCN })}
            </div>
          </Card>
        </div>
      ),
    },
    {
      key: 'annotations',
      label: (
        <span>
          在线批注
          {annotations.length > 0 && (
            <Badge 
              count={annotations.filter(a => a.status === 'open').length} 
              className="ml-2"
              style={{ backgroundColor: '#e85d04' }}
            />
          )}
        </span>
      ),
      children: (
        <div className="space-y-6">
          {onlineUsers.length > 0 && (
            <div className="bg-[#2d6a4f]/5 rounded-lg p-3 flex items-center gap-3">
              <div className="flex -space-x-2">
                {onlineUsers.slice(0, 5).map((u) => (
                  <Tooltip key={u.userId} title={`${u.userName} 在线`}>
                    <Avatar 
                      size="small"
                      style={{ 
                        border: '2px solid white',
                        backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(u.userId) % 4]
                      }}
                    >
                      {u.userName?.charAt(0)}
                    </Avatar>
                  </Tooltip>
                ))}
              </div>
              <span className="text-sm text-gray-600">
                {onlineUsers.length} 位用户正在查看此标本
              </span>
              <div className="online-dot ml-auto" />
            </div>
          )}
          
          {isResearcher() && (
            <Card size="small">
              <Form form={annotationForm} onFinish={handleCreateAnnotation}>
                <Row gutter={[8, 8]} align="middle">
                  <Col flex="auto">
                    <Form.Item
                      name="content"
                      rules={[{ required: true, message: '请输入批注内容' }]}
                      className="mb-0"
                    >
                      <TextArea 
                        rows={3} 
                        placeholder="添加批注，支持与其他研究人员实时讨论..."
                        showCount
                        maxLength={1000}
                      />
                    </Form.Item>
                  </Col>
                </Row>
                <Row gutter={[8, 8]} align="middle" className="mt-3">
                  <Col>
                    <Form.Item name="priority" className="mb-0">
                      <Select defaultValue="normal" style={{ width: 120 }}>
                        <Option value="low">低优先级</Option>
                        <Option value="normal">普通</Option>
                        <Option value="high">高优先级</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col flex="auto" className="text-right">
                    <Button type="primary" htmlType="submit" icon={<SendOutlined />}>
                      发布批注
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card>
          )}
          
          <Spin spinning={annotationsLoading}>
            {annotations.length > 0 ? (
              <List
                dataSource={annotations}
                renderItem={(annotation) => (
                  <Card 
                    key={annotation.id}
                    size="small"
                    className="mb-4"
                    title={
                      <div className="flex items-center justify-between">
                        <Space>
                          <Avatar 
                            style={{ 
                              backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(annotation.createdBy.id) % 4]
                            }}
                            icon={<UserOutlined />}
                          />
                          <div>
                            <div className="font-medium">{annotation.createdBy.name}</div>
                            <div className="text-xs text-gray-500">
                              {format(new Date(annotation.createdAt), 'yyyy-MM-dd HH:mm', { locale: zhCN })}
                            </div>
                          </div>
                        </Space>
                        <Space>
                          {annotation.priority === 'high' && (
                            <Tag color="red" className="mr-2">高优先级</Tag>
                          )}
                          {getAnnotationStatusTag(annotation.status)}
                          {isResearcher() && annotation.status !== 'closed' && (
                            <Dropdown
                              menu={{
                                items: [
                                  { key: 'resolved', label: '标记为已解决', onClick: () => handleAnnotationStatusChange(annotation.id, 'resolved') },
                                  { key: 'closed', label: '关闭批注', onClick: () => handleAnnotationStatusChange(annotation.id, 'closed') },
                                ],
                              }}
                            >
                              <Button type="text" size="small" icon={<MoreOutlined />} />
                            </Dropdown>
                          )}
                        </Space>
                      </div>
                    }
                    bodyStyle={{ paddingTop: 12 }}
                  >
                    <p className="text-gray-700 mb-4">{annotation.content}</p>
                    
                    {typingUsers.has(annotation.id) && (
                      <div className="text-sm text-gray-500 mb-3 flex items-center gap-2">
                        <div className="typing-indicator">
                          <span /><span /><span />
                        </div>
                        有人正在输入...
                      </div>
                    )}
                    
                    {annotation.replies && annotation.replies.length > 0 && (
                      <div className="bg-gray-50 rounded-lg p-3 mb-3 space-y-3">
                        {annotation.replies.map((reply) => (
                          <div key={reply.id} className="flex gap-3">
                            <Avatar 
                              size="small"
                              style={{ 
                                backgroundColor: ['#2d6a4f', '#1e3a5f', '#e85d04', '#6a4c93'][parseInt(reply.createdBy.id) % 4]
                              }}
                            >
                              {reply.createdBy.name?.charAt(0)}
                            </Avatar>
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-medium text-gray-700">{reply.createdBy.name}</span>
                                <span className="text-xs text-gray-400">
                                  {format(new Date(reply.createdAt), 'MM-dd HH:mm', { locale: zhCN })}
                                </span>
                              </div>
                              <p className="text-sm text-gray-700 mb-0">{reply.content}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {isResearcher() && annotation.status !== 'closed' && (
                      <div>
                        {replyingTo === annotation.id ? (
                          <Form 
                            form={replyForm} 
                            onFinish={(values) => handleAddReply(annotation.id, values)}
                          >
                            <Row gutter={[8, 8]}>
                              <Col flex="auto">
                                <Form.Item
                                  name={`reply-${annotation.id}`}
                                  rules={[{ required: true, message: '请输入回复内容' }]}
                                  className="mb-0"
                                >
                                  <Input 
                                    placeholder="输入回复..." 
                                    size="middle"
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        replyForm.submit();
                                      }
                                    }}
                                  />
                                </Form.Item>
                              </Col>
                              <Col>
                                <Space>
                                  <Button onClick={() => setReplyingTo(null)}>取消</Button>
                                  <Button type="primary" htmlType="submit" size="middle">
                                    回复
                                  </Button>
                                </Space>
                              </Col>
                            </Row>
                          </Form>
                        ) : (
                          <Button 
                            type="link" 
                            size="small" 
                            icon={<MessageOutlined />}
                            onClick={() => setReplyingTo(annotation.id)}
                            className="pl-0"
                          >
                            回复 ({annotation.replies?.length || 0})
                          </Button>
                        )}
                      </div>
                    )}
                  </Card>
                )}
              />
            ) : (
              <Empty 
                description={
                  <div className="text-gray-500">
                    <MessageOutlined className="text-4xl mb-2 text-gray-300" />
                    <p>暂无批注</p>
                    {isResearcher() && <p className="text-sm">添加第一条批注开始协作讨论</p>}
                  </div>
                } 
              />
            )}
          </Spin>
        </div>
      ),
    },
    {
      key: 'files',
      label: (
        <span>
          关联文件
          {files.length > 0 && <Badge count={files.length} className="ml-2" />}
        </span>
      ),
      children: (
        <div className="space-y-6">
          {isResearcher() && (
            <Card size="small">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">上传文件</div>
                  <div className="text-sm text-gray-500">
                    支持图片、文档、数据等多种格式，单个文件最大 50MB
                  </div>
                </div>
                <Upload
                  beforeUpload={handleFileUpload}
                  showUploadList={false}
                  multiple
                >
                  <Button type="primary" icon={<UploadOutlined />}>
                    选择文件上传
                  </Button>
                </Upload>
              </div>
              
              {Object.keys(uploadProgress).length > 0 && (
                <div className="mt-4 space-y-2">
                  {Object.entries(uploadProgress).map(([id, percent]) => (
                    <Progress 
                      key={id} 
                      percent={percent} 
                      status={percent === 100 ? 'success' : 'active'}
                      size="small"
                    />
                  ))}
                </div>
              )}
            </Card>
          )}
          
          {files.length > 0 ? (
            <List
              grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4 }}
              dataSource={files}
              renderItem={(file) => (
                <List.Item>
                  <Card 
                    size="small"
                    className="card-hover h-full"
                    bodyStyle={{ padding: 12 }}
                    actions={[
                      <Tooltip key="download" title="下载">
                        <Button 
                          type="text" 
                          size="small" 
                          icon={<DownloadOutlined />}
                          onClick={() => handleDownload(file)}
                        />
                      </Tooltip>,
                      <Tooltip key="unlink" title="取消关联">
                        <Button 
                          type="text" 
                          size="small" 
                          icon={<ScissorOutlined />}
                          onClick={() => {
                            fileAPI.unlinkFileFromSpecimen(file.id);
                            fetchFiles({ specimenId: id });
                            message.success('已取消关联');
                          }}
                        />
                      </Tooltip>,
                      isCurator() ? (
                        <Popconfirm
                          key="delete"
                          title="确定要删除这个文件吗？"
                          onConfirm={() => handleDeleteFile(file.id)}
                          okText="删除"
                          cancelText="取消"
                          okButtonProps={{ danger: true }}
                        >
                          <Tooltip title="删除">
                            <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                          </Tooltip>
                        </Popconfirm>
                      ) : null,
                    ].filter(Boolean) as any[]}
                  >
                    <div className="flex flex-col items-center text-center">
                      <div className="text-4xl mb-2">{getFileIcon(file.mimeType)}</div>
                      <div 
                        className="font-medium text-sm truncate w-full"
                        title={file.originalName}
                      >
                        {file.originalName}
                      </div>
                      <div className="text-xs text-gray-500 mt-1">
                        {formatFileSize(file.size)}
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        {format(new Date(file.createdAt), 'MM-dd', { locale: zhCN })}
                      </div>
                    </div>
                  </Card>
                </List.Item>
              )}
            />
          ) : (
            <Empty 
              description={
                <div className="text-gray-500">
                  <FolderOutlined className="text-4xl mb-2 text-gray-300" />
                  <p>暂无关联文件</p>
                  {isResearcher() && <p className="text-sm">上传文件并关联到此标本</p>}
                </div>
              } 
            />
          )}
          
          {isResearcher() && (
            <Card size="small">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">从文件库关联</div>
                  <div className="text-sm text-gray-500">
                    选择已上传的文件关联到此标本
                  </div>
                </div>
                <Button 
                  icon={<LinkOutlined />}
                  onClick={() => {
                    fileAPI.getFiles({}).then((res) => {
                      setAllFiles(res.items);
                      setLinkModalVisible(true);
                    });
                  }}
                >
                  选择文件
                </Button>
              </div>
            </Card>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button 
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/specimens')}
        >
          返回列表
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-gray-800 mb-0">
              {currentSpecimen.scientificName}
            </h1>
            {currentSpecimen.commonName && (
              <span className="text-gray-500">
                ({currentSpecimen.commonName})
              </span>
            )}
            {getStatusTag(currentSpecimen.status)}
          </div>
          <div className="text-sm text-gray-500 mt-1">
            标本编号：{currentSpecimen.catalogNumber}
          </div>
        </div>
      </div>
      
      <Card bodyStyle={{ padding: 0 }}>
        <Tabs 
          items={tabItems} 
          defaultActiveKey="info"
          className="px-6"
        />
      </Card>

      <Modal
        title="更新标本状态"
        open={statusModalVisible}
        onCancel={() => setStatusModalVisible(false)}
        footer={null}
      >
        <div className="space-y-3">
          {Object.entries(SPECIMEN_STATUS).map(([value, label]) => (
            <Button 
              key={value}
              block
              type={currentSpecimen.status === value ? 'primary' : 'default'}
              onClick={() => handleStatusChange(value as Specimen['status'])}
            >
              {label}
            </Button>
          ))}
        </div>
      </Modal>

      <Modal
        title="关联已有文件"
        open={linkModalVisible}
        onCancel={() => setLinkModalVisible(false)}
        footer={null}
        width={600}
      >
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {allFiles.filter(f => f.specimenId !== id).map((file) => (
            <div 
              key={file.id}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
              onClick={() => {
                fileAPI.linkFileToSpecimen(file.id, id!);
                fetchFiles({ specimenId: id });
                setLinkModalVisible(false);
                message.success('关联成功');
              }}
            >
              <span className="text-2xl">{getFileIcon(file.mimeType)}</span>
              <div className="flex-1">
                <div className="font-medium">{file.originalName}</div>
                <div className="text-xs text-gray-500">{formatFileSize(file.size)}</div>
              </div>
              <LinkOutlined className="text-gray-400" />
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
};

import { FolderOutlined } from '@ant-design/icons';
export default SpecimenDetail;
