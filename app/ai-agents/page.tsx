"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { toast } from "sonner";
import { MainLayout } from "@/components/layout/main-layout";
import { 
  Plus, 
  Settings, 
  Play, 
  Edit, 
  Trash2, 
  Bot, 
  Activity,
  FileText,
  BarChart3,
  Clock,
  CheckCircle,
  XCircle
} from "lucide-react";

interface Agent {
  id: string;
  name: string;
  display_name: string;
  description?: string;
  category: string;
  ai_provider: string;
  ai_model: string;
  ai_temperature: number;
  ai_max_tokens: number;
  status: string;
  version: string;
  usage_count: number;
  created_at: string;
}

interface AgentPrompt {
  id: string;
  agent_id: string;
  system_prompt: string;
  user_prompt_template: string;
  prompt_variables: Array<{
    name: string;
    description: string;
    required: boolean;
    default?: any;
  }>;
  version: string;
  is_active: boolean;
  success_rate: number;
  avg_response_time: number;
  quality_score: number;
}

interface ExecutionRecord {
  id: string;
  agent_id: string;
  execution_context: string;
  status: string;
  response_time: number;
  executed_at: string;
  quality_rating?: number;
}

export default function AIAgentsPage() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);
  const [prompts, setPrompts] = useState<AgentPrompt[]>([]);
  const [executions, setExecutions] = useState<ExecutionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showPromptDialog, setShowPromptDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);

  // 表单状态
  const [formData, setFormData] = useState({
    name: '',
    display_name: '',
    description: '',
    category: 'document',
    ai_provider: 'deepseek',
    ai_model: 'deepseek-reasoner',
    ai_temperature: 0.7,
    ai_max_tokens: 4000
  });

  const [promptData, setPromptData] = useState({
    system_prompt: '',
    user_prompt_template: '',
    prompt_variables: '[]'
  });

  // 编辑表单数据
  const [editFormData, setEditFormData] = useState({
    display_name: '',
    description: '',
    ai_provider: 'deepseek',
    ai_model: 'deepseek-reasoner',
    ai_temperature: 0.7,
    ai_max_tokens: 4000,
    status: 'active',
    system_prompt: '',
    user_prompt_template: ''
  });

  // 加载Agent列表
  useEffect(() => {
    fetchAgents();
  }, []);

  const fetchAgents = async () => {
    try {
      const response = await fetch('/api/ai/agents');
      if (response.ok) {
        const data = await response.json();
        setAgents(data.data || []);
      }
    } catch (error) {
      console.error('加载Agent列表失败:', error);
      toast.error('加载Agent列表失败');
    } finally {
      setLoading(false);
    }
  };

  const fetchAgentDetails = async (agentId: string) => {
    try {
      const response = await fetch(`/api/ai/agents/${agentId}`);
      if (response.ok) {
        const data = await response.json();
        setSelectedAgent(data.data.agent);
        setPrompts(data.data.prompts || []);
        setExecutions(data.data.recent_executions || []);
      }
    } catch (error) {
      console.error('加载Agent详情失败:', error);
      toast.error('加载Agent详情失败');
    }
  };

  const createAgent = async () => {
    try {
      const response = await fetch('/api/ai/agents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          system_prompt: '你是一个专业的AI助手，擅长处理各种任务。',
          user_prompt_template: '请处理以下请求：{{user_input}}',
          prompt_variables: JSON.stringify([
            { name: 'user_input', description: '用户输入内容', required: true }
          ])
        })
      });

      if (response.ok) {
        toast.success('Agent创建成功');
        setShowCreateDialog(false);
        setFormData({
          name: '',
          display_name: '',
          description: '',
          category: 'document',
          ai_provider: 'deepseek',
          ai_model: 'deepseek-reasoner',
          ai_temperature: 0.7,
          ai_max_tokens: 4000
        });
        fetchAgents();
      } else {
        const error = await response.json();
        toast.error(error.error || '创建Agent失败');
      }
    } catch (error) {
      console.error('创建Agent失败:', error);
      toast.error('创建Agent失败');
    }
  };

  const updatePrompt = async () => {
    try {
      // 这里需要实现更新提示词的API  
      toast.success('提示词更新成功');
      setShowPromptDialog(false);
    } catch (error) {
      console.error('更新提示词失败:', error);
      toast.error('更新提示词失败');
    }
  };

  const openEditDialog = async (agent: Agent) => {
    setEditingAgent(agent);
    
    // 获取Agent详情包括提示词
    try {
      const response = await fetch(`/api/ai/agents/${agent.id}`);
      if (response.ok) {
        const data = await response.json();
        const activePrompt = data.data.prompts.find((p: AgentPrompt) => p.is_active);
        
        setEditFormData({
          display_name: agent.display_name,
          description: agent.description || '',
          ai_provider: agent.ai_provider,
          ai_model: agent.ai_model,
          ai_temperature: agent.ai_temperature,
          ai_max_tokens: agent.ai_max_tokens,
          status: agent.status,
          system_prompt: activePrompt?.system_prompt || '',
          user_prompt_template: activePrompt?.user_prompt_template || ''
        });
        setShowEditDialog(true);
      }
    } catch (error) {
      console.error('获取Agent详情失败:', error);
      // 如果获取失败，仍然打开对话框，只是没有提示词数据
      setEditFormData({
        display_name: agent.display_name,
        description: agent.description || '',
        ai_provider: agent.ai_provider,
        ai_model: agent.ai_model,
        ai_temperature: agent.ai_temperature,
        ai_max_tokens: agent.ai_max_tokens,
        status: agent.status,
        system_prompt: '',
        user_prompt_template: ''
      });
      setShowEditDialog(true);
    }
  };

  const updateAgent = async () => {
    if (!editingAgent) return;

    try {
      // 更新Agent基本配置
      const { system_prompt, user_prompt_template, ...agentData } = editFormData;
      
      const response = await fetch(`/api/ai/agents/${editingAgent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(agentData)
      });

      if (!response.ok) {
        const error = await response.json();
        toast.error(error.error || '更新Agent失败');
        return;
      }

      // 如果有提示词内容，更新提示词
      if (system_prompt && user_prompt_template) {
        const promptResponse = await fetch(`/api/ai/agents/${editingAgent.id}/prompts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_prompt,
            user_prompt_template,
            prompt_variables: [],
            version: `v${Date.now()}`,
            set_as_active: true
          })
        });

        if (!promptResponse.ok) {
          toast.error('Agent配置更新成功，但提示词更新失败');
        } else {
          toast.success('Agent配置和提示词更新成功');
        }
      } else {
        toast.success('Agent配置更新成功');
      }

      setShowEditDialog(false);
      setEditingAgent(null);
      fetchAgents(); // 重新获取Agent列表
    } catch (error) {
      console.error('更新Agent失败:', error);
      toast.error('更新Agent失败');
    }
  };

  const testAgent = async (agentId: string) => {
    try {
      const response = await fetch('/api/ai/agent/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentName: agents.find(a => a.id === agentId)?.name,
          context: 'test_execution',
          variables: {
            test_input: '这是一个测试输入'
          }
        })
      });

      if (response.ok) {
        toast.success('Agent测试成功');
      } else {
        toast.error('Agent测试失败');
      }
    } catch (error) {
      console.error('Agent测试失败:', error);
      toast.error('Agent测试失败');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { label: '活跃', variant: 'default' as const, icon: CheckCircle },
      inactive: { label: '停用', variant: 'secondary' as const, icon: XCircle },
      testing: { label: '测试', variant: 'outline' as const, icon: Clock }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.inactive;
    const Icon = config.icon;
    
    return (
      <Badge variant={config.variant} className="gap-1">
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const getCategoryIcon = (category: string) => {
    const icons = {
      document: FileText,
      analysis: BarChart3,
      generation: Edit,
      translation: Bot
    };
    
    const Icon = icons[category as keyof typeof icons] || Bot;
    return <Icon className="h-4 w-4" />;
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Bot className="h-8 w-8 mx-auto mb-2 animate-spin" />
            <p>加载AI Agent列表...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI Agents</h1>
          <p className="text-muted-foreground">管理和配置AI智能助手</p>
        </div>
        
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              创建Agent
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>创建新的AI Agent</DialogTitle>
              <DialogDescription>
                配置一个新的AI智能助手来处理特定任务
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Agent名称</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="如: document_analyzer"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="display_name">显示名称</Label>
                  <Input
                    id="display_name"
                    value={formData.display_name}
                    onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                    placeholder="如: 文档分析助手"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">描述</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Agent的功能描述"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">分类</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData({ ...formData, category: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="document">文档处理</SelectItem>
                      <SelectItem value="analysis">数据分析</SelectItem>
                      <SelectItem value="generation">内容生成</SelectItem>
                      <SelectItem value="translation">翻译</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai_provider">AI提供商</Label>
                  <Select value={formData.ai_provider} onValueChange={(value) => setFormData({ ...formData, ai_provider: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deepseek">DeepSeek</SelectItem>
                      <SelectItem value="openai">OpenAI</SelectItem>
                      <SelectItem value="claude">Claude</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ai_model">模型</Label>
                  <Input
                    id="ai_model"
                    value={formData.ai_model}
                    onChange={(e) => setFormData({ ...formData, ai_model: e.target.value })}
                    placeholder="deepseek-reasoner"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai_temperature">温度</Label>
                  <Input
                    id="ai_temperature"
                    type="number"
                    min="0"
                    max="2"
                    step="0.1"
                    value={formData.ai_temperature}
                    onChange={(e) => setFormData({ ...formData, ai_temperature: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ai_max_tokens">最大Token</Label>
                  <Input
                    id="ai_max_tokens"
                    type="number"
                    value={formData.ai_max_tokens}
                    onChange={(e) => setFormData({ ...formData, ai_max_tokens: parseInt(e.target.value) })}
                  />
                </div>
              </div>
            </div>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                取消
              </Button>
              <Button onClick={createAgent}>
                创建Agent
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* 编辑Agent对话框 */}
        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>编辑AI Agent</DialogTitle>
              <DialogDescription>
                修改AI智能助手的配置信息和提示词
              </DialogDescription>
            </DialogHeader>
            
            <Tabs defaultValue="config" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="config">基础配置</TabsTrigger>
                <TabsTrigger value="prompts">提示词设置</TabsTrigger>
              </TabsList>

              <TabsContent value="config" className="space-y-4 mt-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_display_name">显示名称</Label>
                  <Input
                    id="edit_display_name"
                    value={editFormData.display_name}
                    onChange={(e) => setEditFormData({ ...editFormData, display_name: e.target.value })}
                    placeholder="如: 文档分析助手"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_status">状态</Label>
                  <Select value={editFormData.status} onValueChange={(value) => setEditFormData({ ...editFormData, status: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">活跃</SelectItem>
                      <SelectItem value="inactive">停用</SelectItem>
                      <SelectItem value="testing">测试</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="edit_description">描述</Label>
                <Textarea
                  id="edit_description"
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  placeholder="Agent的功能描述"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_ai_provider">AI提供商</Label>
                  <Select value={editFormData.ai_provider} onValueChange={(value) => setEditFormData({ ...editFormData, ai_provider: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="deepseek">DeepSeek</SelectItem>
                      <SelectItem value="openai">OpenAI</SelectItem>
                      <SelectItem value="claude">Claude</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_ai_model">模型</Label>
                  <Input
                    id="edit_ai_model"
                    value={editFormData.ai_model}
                    onChange={(e) => setEditFormData({ ...editFormData, ai_model: e.target.value })}
                    placeholder="deepseek-reasoner"
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_ai_temperature">温度</Label>
                  <Input
                    id="edit_ai_temperature"
                    type="number"
                    min="0"
                    max="2"
                    step="0.1"
                    value={editFormData.ai_temperature}
                    onChange={(e) => setEditFormData({ ...editFormData, ai_temperature: parseFloat(e.target.value) })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit_ai_max_tokens">最大Token</Label>
                  <Input
                    id="edit_ai_max_tokens"
                    type="number"
                    value={editFormData.ai_max_tokens}
                    onChange={(e) => setEditFormData({ ...editFormData, ai_max_tokens: parseInt(e.target.value) })}
                  />
                </div>
                </div>
              </TabsContent>

              <TabsContent value="prompts" className="space-y-4 mt-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit_system_prompt">系统提示词</Label>
                    <Textarea
                      id="edit_system_prompt"
                      value={editFormData.system_prompt}
                      onChange={(e) => setEditFormData({ ...editFormData, system_prompt: e.target.value })}
                      placeholder="你是一个专业的AI助手..."
                      className="min-h-[200px] font-mono text-sm"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit_user_prompt_template">用户提示词模板</Label>
                    <Textarea
                      id="edit_user_prompt_template"
                      value={editFormData.user_prompt_template}
                      onChange={(e) => setEditFormData({ ...editFormData, user_prompt_template: e.target.value })}
                      placeholder="请处理以下请求：{{user_input}}"
                      className="min-h-[300px] font-mono text-sm"
                    />
                  </div>
                  
                  <div className="p-4 bg-muted rounded-lg">
                    <h4 className="font-medium mb-2">提示词说明</h4>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      <li>• 系统提示词定义AI助手的角色和行为规范</li>
                      <li>• 用户提示词模板支持变量替换，如 {`{{document_content}}`}</li>
                      <li>• 修改提示词后会创建新版本并设为活跃状态</li>
                      <li>• 建议在测试环境中验证提示词效果后再正式使用</li>
                    </ul>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowEditDialog(false)}>
                取消
              </Button>
              <Button onClick={updateAgent}>
                保存修改
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="agents" className="space-y-4">
        <TabsList>
          <TabsTrigger value="agents">Agent列表</TabsTrigger>
          <TabsTrigger value="executions">执行记录</TabsTrigger>
          <TabsTrigger value="analytics">统计分析</TabsTrigger>
        </TabsList>

        <TabsContent value="agents" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {agents.map((agent) => (
              <Card key={agent.id} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getCategoryIcon(agent.category)}
                      <CardTitle className="text-lg">{agent.display_name}</CardTitle>
                    </div>
                    {getStatusBadge(agent.status)}
                  </div>
                  <CardDescription className="line-clamp-2">
                    {agent.description || '暂无描述'}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  <div className="text-sm space-y-1">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">模型:</span>
                      <span className="font-mono text-xs">{agent.ai_model}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">使用次数:</span>
                      <span>{agent.usage_count || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">版本:</span>
                      <span>{agent.version}</span>
                    </div>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => testAgent(agent.id)}
                      className="flex-1"
                    >
                      <Play className="h-3 w-3 mr-1" />
                      测试
                    </Button>
                    <Button 
                      size="sm" 
                      onClick={() => openEditDialog(agent)}
                      className="flex-1"
                    >
                      <Settings className="h-3 w-3 mr-1" />
                      配置
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          {agents.length === 0 && (
            <Card>
              <CardContent className="text-center py-12">
                <Bot className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">暂无Agent</h3>
                <p className="text-muted-foreground mb-4">创建第一个AI智能助手开始使用</p>
                <Button onClick={() => setShowCreateDialog(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  创建Agent
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="executions">
          <Card>
            <CardHeader>
              <CardTitle>执行记录</CardTitle>
              <CardDescription>查看Agent的执行历史和性能指标</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Agent</TableHead>
                    <TableHead>执行上下文</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>响应时间</TableHead>
                    <TableHead>执行时间</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {executions.map((execution) => (
                    <TableRow key={execution.id}>
                      <TableCell>
                        {agents.find(a => a.id === execution.agent_id)?.display_name || '-'}
                      </TableCell>
                      <TableCell>{execution.execution_context}</TableCell>
                      <TableCell>{getStatusBadge(execution.status)}</TableCell>
                      <TableCell>{execution.response_time}ms</TableCell>
                      <TableCell>
                        {new Date(execution.executed_at).toLocaleString()}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  使用统计
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-2xl font-bold">{agents.length}</div>
                  <p className="text-sm text-muted-foreground">总Agent数量</p>
                </div>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  成功率
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-2xl font-bold">--</div>
                  <p className="text-sm text-muted-foreground">平均成功率</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
      </div>
    </MainLayout>
  );
}
