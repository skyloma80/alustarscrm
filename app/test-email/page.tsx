'use client';

import { useState, useRef, ChangeEvent, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { Upload, FileText, Paperclip } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';

export default function TestEmailPage() {
  const [email, setEmail] = useState('15023322360@163.com');
  const [subject, setSubject] = useState('测试邮件 - 带附件');
  const [content, setContent] = useState('这是一封测试邮件，包含附件。请查收。');
  const [isSending, setIsSending] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  interface SupabaseFile {
    id: string;
    name: string;
    path: string;
    size: number;
    mimeType?: string;
    type?: string;
    created_at: string;
    downloadUrl?: string;
  }

  const [supabaseFiles, setSupabaseFiles] = useState<SupabaseFile[]>([]);
  const [isLoadingSupabaseFiles, setIsLoadingSupabaseFiles] = useState(false);
  const [selectedSupabaseFiles, setSelectedSupabaseFiles] = useState<string[]>([]);
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 处理文件选择
  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFiles(Array.from(e.target.files));
    }
  };

  // 加载Supabase中的文件列表
  const loadSupabaseFiles = async () => {
    try {
      setIsLoadingSupabaseFiles(true);
      console.log('开始加载 Supabase 文件列表...');
      
      // 直接使用 Supabase 客户端获取文件列表
      const supabase = createClient();
      
      // 1. 从 files 表获取文件元数据
      console.log('正在从 files 表查询文件元数据...');
      const { data: files, error: filesError, count } = await supabase
        .from('files')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });
      
      console.log('files 表查询结果:', { files, count, error: filesError });
      
      if (filesError) {
        console.error('查询 files 表时出错:', filesError);
        throw filesError;
      }
      
      if (!files || files.length === 0) {
        console.log('未找到文件，files 表为空或没有权限访问');
        toast({
          title: '提示',
          description: '没有找到任何文件，请先上传文件到项目文档',
        });
        setSupabaseFiles([]);
        return;
      }
      
      console.log(`找到 ${files.length} 个文件，正在获取下载链接...`);
      
      // 2. 获取每个文件的公共 URL
      const filesWithUrls = await Promise.all(
        files.map(async (file) => {
          try {
            console.log(`处理文件: ${file.name} (${file.path})`);
            
            // 检查文件是否存在
            const { data: fileExists } = supabase.storage
              .from('documents')
              .getPublicUrl(file.path);
              
            console.log(`文件 ${file.name} 的公共 URL:`, fileExists);
            
            return {
              id: file.id,
              name: file.name || file.path.split('/').pop() || '未命名文件',
              path: file.path,
              size: file.size || 0,
              created_at: file.created_at,
              type: file.type || 'application/octet-stream',
              mimeType: file.type,
              downloadUrl: fileExists?.publicUrl
            } as SupabaseFile;
          } catch (error) {
            console.error(`处理文件 ${file.name} 时出错:`, error);
            return null;
          }
        })
      );
      
      // 过滤掉处理失败的文件
      const validFiles = filesWithUrls.filter((file): file is SupabaseFile => file !== null);
      console.log(`成功加载 ${validFiles.length} 个有效文件`);
      
      setSupabaseFiles(validFiles);
      
    } catch (error) {
      console.error('加载文件列表时出错:', error);
      toast({
        title: '错误',
        description: error instanceof Error ? error.message : '加载文件列表失败',
        variant: 'destructive',
      });
    } finally {
      setIsLoadingSupabaseFiles(false);
    }
  };

  // 切换Supabase文件选择
  const toggleSupabaseFile = (filePath: string) => {
    console.log('切换文件选择，当前选中的文件路径:', filePath);
    console.log('切换前的选中文件列表:', selectedSupabaseFiles);
    
    setSelectedSupabaseFiles(prev => {
      const newSelection = prev.includes(filePath)
        ? prev.filter(path => path !== filePath)
        : [...prev, filePath];
      
      console.log('切换后的选中文件列表:', newSelection);
      return newSelection;
    });
  };
  
  // 格式化文件大小
  const formatFileSize = useCallback((bytes: number = 0) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  // 获取选中的文件
  const getSelectedFiles = () => {
    console.log('获取选中的文件，当前所有文件:', supabaseFiles);
    console.log('当前选中的文件路径:', selectedSupabaseFiles);
    
    // 使用 path 而不是 id 来匹配文件
    const selected = supabaseFiles.filter(file => selectedSupabaseFiles.includes(file.path));
    console.log('根据路径匹配到的文件:', selected);
    
    return selected;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email) {
      toast({
        title: '错误',
        description: '请输入收件人邮箱',
        variant: 'destructive',
      });
      return;
    }
    
    if (selectedFiles.length === 0 && selectedSupabaseFiles.length === 0) {
      toast({
        title: '提示',
        description: '请至少选择一个文件作为附件',
        variant: 'default',
      });
      return;
    }

    setIsSending(true);
    setResult(null);

    const formData = new FormData();
    formData.append('to', email);
    formData.append('subject', subject);
    formData.append('content', content);

    // 添加本地文件
    selectedFiles.forEach((file) => {
      formData.append('files', file);
    });

    // 添加Supabase文件
    const selectedFilesData = getSelectedFiles();
    console.log('准备发送的 Supabase 文件:', selectedFilesData);
    
    // 确保至少有一个文件被选中
    if (selectedFilesData.length > 0) {
      // 将选中的文件数据转换为 JSON 字符串
      const filesJson = JSON.stringify(selectedFilesData.map(file => ({
        id: file.id,
        name: file.name,
        path: file.path,
        size: file.size,
        type: file.mimeType || file.type || 'application/octet-stream'
      })));
      
      console.log('添加 Supabase 文件到 FormData:', filesJson);
      
      // 创建一个 Blob 对象并添加到 FormData
      const blob = new Blob([filesJson], { type: 'application/json' });
      formData.append('supabaseFiles', blob, 'files.json');
    } else {
      console.log('没有选择任何 Supabase 文件');
    }

    try {
      const response = await fetch('/api/email/test', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      
      if (response.ok) {
        setResult({ success: true, message: '邮件发送成功！' });
        toast({
          title: '成功',
          description: '测试邮件已发送',
        });
        // 清空已选文件
        setSelectedFiles([]);
        setSelectedSupabaseFiles([]);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        throw new Error(data.error || '发送邮件失败');
      }
    } catch (error) {
      console.error('发送邮件时出错:', error);
      setResult({ 
        success: false, 
        message: error instanceof Error ? error.message : '发送邮件时出错' 
      });
      toast({
        title: '错误',
        description: '发送邮件失败，请检查控制台获取更多信息',
        variant: 'destructive',
      });
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="container mx-auto py-8">
      <Toaster />
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle>邮件发送测试</CardTitle>
          <CardDescription>
            使用此页面测试邮件发送功能。确保您已在个人设置中正确配置了SMTP设置。
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">收件人邮箱</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="recipient@example.com"
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="subject">邮件主题</Label>
              <Input
                id="subject"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="邮件主题"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="content">邮件内容</Label>
              <textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 min-h-[100px]"
                placeholder="邮件内容..."
                required
              />
            </div>

            <div className="space-y-2">
              <Label>上传本地附件</Label>
              <div className="flex items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  multiple
                  className="hidden"
                  id="file-upload"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-4 w-4 mr-2" />
                  选择文件
                </Button>
                {selectedFiles.length > 0 && (
                  <span className="text-sm text-muted-foreground">
                    已选择 {selectedFiles.length} 个文件
                  </span>
                )}
              </div>
              {selectedFiles.length > 0 && (
                <div className="mt-2 space-y-1">
                  {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center text-sm">
                      <FileText className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span className="truncate">{file.name}</span>
                      <span className="text-muted-foreground ml-2">
                        {(file.size / 1024).toFixed(1)} KB
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>从Supabase选择文件</Label>
                <div className="space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => window.open('/documents', '_blank')}
                  >
                    管理文件
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={loadSupabaseFiles}
                    disabled={isLoadingSupabaseFiles}
                  >
                    {isLoadingSupabaseFiles ? '加载中...' : '刷新文件列表'}
                  </Button>
                </div>
              </div>
              <div className="border rounded-md p-2 max-h-60 overflow-y-auto">
                {isLoadingSupabaseFiles ? (
                  <div className="flex items-center justify-center p-4 text-sm text-muted-foreground">
                    加载中...
                  </div>
                ) : supabaseFiles.length > 0 ? (
                  <div className="space-y-2">
                    {supabaseFiles.map((file) => (
                      <div key={file.path} className="flex items-center justify-between p-2 border rounded hover:bg-muted/50">
                        <div className="flex items-center space-x-2 flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={selectedSupabaseFiles.includes(file.path)}
                            onChange={() => toggleSupabaseFile(file.path)}
                            className="h-4 w-4 flex-shrink-0"
                          />
                          <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="truncate text-sm">{file.name}</span>
                        </div>
                        <div className="text-xs text-muted-foreground whitespace-nowrap ml-2">
                          {formatFileSize(file.size)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    没有可用的文件，请先上传文件到 Supabase 存储
                  </div>
                )}
              </div>
              {selectedSupabaseFiles.length > 0 && (
                <div className="text-sm text-muted-foreground">
                  已选择 {selectedSupabaseFiles.length} 个文件
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={isSending}>
                {isSending ? '发送中...' : '发送测试邮件'}
              </Button>
            </div>

            {result && (
              <div className={`p-4 rounded-md ${
                result.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
              }`}>
                {result.message}
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
