/**
 * 表单页面模板
 * 
 * 此模板展示了如何创建一个标准的数据录入/编辑表单页面，包含：
 * - 表单验证
 * - 数据提交
 * - 错误处理
 * - 加载状态
 * - 成功反馈
 * 
 * 使用方法：
 * 1. 复制此文件到你的项目
 * 2. 根据业务需求修改字段和验证规则
 * 3. 调整表单布局和样式
 */

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeft, Save, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { useToast } from '@/hooks/use-toast'
import { Checkbox } from '@/components/ui/checkbox'

// ============ 表单验证Schema ============
const formSchema = z.object({
  // 基本信息
  name: z.string()
    .min(2, '名称至少2个字符')
    .max(50, '名称最多50个字符'),
  
  email: z.string()
    .email('请输入有效的邮箱地址'),
  
  phone: z.string()
    .regex(/^1[3-9]\d{9}$/, '请输入有效的手机号')
    .optional()
    .or(z.literal('')),
  
  // 分类和状态
  category: z.string()
    .min(1, '请选择分类'),
  
  status: z.enum(['active', 'inactive', 'pending'], {
    required_error: '请选择状态',
  }),
  
  // 数值字段
  priority: z.number()
    .min(1, '优先级最小为1')
    .max(10, '优先级最大为10')
    .optional(),
  
  // 文本字段
  description: z.string()
    .max(500, '描述最多500个字符')
    .optional(),
  
  // 复选框
  isPublic: z.boolean()
    .default(false),
  
  // 日期字段
  startDate: z.string()
    .optional(),
  
  // 标签（多选）
  tags: z.array(z.string())
    .optional(),
})

type FormValues = z.infer<typeof formSchema>

// ============ 组件Props ============
interface FormPageTemplateProps {
  id?: string // 编辑模式：传入ID，新增模式：不传
  mode?: 'create' | 'edit'
}

// ============ 组件主体 ============
export default function FormPageTemplate({ 
  id, 
  mode = id ? 'edit' : 'create' 
}: FormPageTemplateProps) {
  const router = useRouter()
  const { toast } = useToast()

  // ========== 状态管理 ==========
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(mode === 'edit')
  
  // ========== 表单初始化 ==========
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      category: '',
      status: 'active',
      description: '',
      isPublic: false,
      tags: [],
    },
  })

  // ========== 加载编辑数据 ==========
  useEffect(() => {
    if (mode === 'edit' && id) {
      loadData()
    }
  }, [id, mode])

  const loadData = async () => {
    setInitialLoading(true)
    try {
      const response = await fetch(`/api/your-endpoint/${id}`)
      if (!response.ok) throw new Error('获取数据失败')

      const data = await response.json()
      
      // 填充表单
      form.reset({
        name: data.name || '',
        email: data.email || '',
        phone: data.phone || '',
        category: data.category || '',
        status: data.status || 'active',
        priority: data.priority,
        description: data.description || '',
        isPublic: data.is_public || false,
        startDate: data.start_date || '',
        tags: data.tags || [],
      })
    } catch (error) {
      toast({
        title: '错误',
        description: '加载数据失败，请重试',
        variant: 'destructive',
      })
      router.back()
    } finally {
      setInitialLoading(false)
    }
  }

  // ========== 表单提交 ==========
  const onSubmit = async (values: FormValues) => {
    setLoading(true)
    try {
      // 准备提交数据
      const submitData = {
        name: values.name,
        email: values.email,
        phone: values.phone || null,
        category: values.category,
        status: values.status,
        priority: values.priority,
        description: values.description || '',
        is_public: values.isPublic,
        start_date: values.startDate || null,
        tags: values.tags || [],
      }

      // 调用API
      const url = mode === 'edit' 
        ? `/api/your-endpoint/${id}` 
        : '/api/your-endpoint'
      
      const method = mode === 'edit' ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(submitData),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || '操作失败')
      }

      const result = await response.json()

      // 成功提示
      toast({
        title: '成功',
        description: mode === 'edit' ? '更新成功' : '创建成功',
      })

      // 跳转回列表页
      router.push('/your-path')
      router.refresh()
    } catch (error) {
      toast({
        title: '错误',
        description: error instanceof Error ? error.message : '操作失败，请重试',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // ========== 保存并继续 ==========
  const handleSaveAndContinue = async () => {
    const isValid = await form.trigger()
    if (!isValid) return

    const values = form.getValues()
    setLoading(true)

    try {
      const response = await fetch('/api/your-endpoint', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(values),
      })

      if (!response.ok) throw new Error('创建失败')

      toast({
        title: '成功',
        description: '创建成功',
      })

      // 清空表单，继续添加
      form.reset()
    } catch (error) {
      toast({
        title: '错误',
        description: '操作失败，请重试',
        variant: 'destructive',
      })
    } finally {
      setLoading(false)
    }
  }

  // ========== 渲染 ==========
  if (initialLoading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-96">
          <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 max-w-4xl">
      {/* 页面标题 */}
      <div className="mb-6">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          返回
        </Button>
        <h1 className="text-3xl font-bold">
          {mode === 'edit' ? '编辑' : '新增'}
        </h1>
        <p className="text-gray-600 mt-1">
          {mode === 'edit' ? '修改现有记录' : '填写以下信息创建新记录'}
        </p>
      </div>

      {/* 表单 */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          {/* 基本信息卡片 */}
          <div className="bg-white rounded-lg shadow p-6 space-y-6">
            <h2 className="text-xl font-semibold mb-4">基本信息</h2>

            {/* 名称 */}
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>名称 *</FormLabel>
                  <FormControl>
                    <Input placeholder="请输入名称" {...field} />
                  </FormControl>
                  <FormDescription>
                    请输入2-50个字符
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 邮箱和手机号（两列布局） */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>邮箱 *</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="example@email.com" 
                        {...field} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>手机号</FormLabel>
                    <FormControl>
                      <Input placeholder="13800138000" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* 分类和状态（两列布局） */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="category"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>分类 *</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="选择分类" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="category1">分类1</SelectItem>
                        <SelectItem value="category2">分类2</SelectItem>
                        <SelectItem value="category3">分类3</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>状态 *</FormLabel>
                    <Select 
                      onValueChange={field.onChange} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="active">活跃</SelectItem>
                        <SelectItem value="inactive">停用</SelectItem>
                        <SelectItem value="pending">待审核</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* 优先级 */}
            <FormField
              control={form.control}
              name="priority"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>优先级</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      min="1" 
                      max="10"
                      placeholder="1-10"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value ? parseInt(e.target.value) : undefined)}
                    />
                  </FormControl>
                  <FormDescription>
                    数字越大优先级越高（1-10）
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* 详细信息卡片 */}
          <div className="bg-white rounded-lg shadow p-6 space-y-6">
            <h2 className="text-xl font-semibold mb-4">详细信息</h2>

            {/* 描述 */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>描述</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="请输入详细描述"
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    最多500个字符
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 开始日期 */}
            <FormField
              control={form.control}
              name="startDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>开始日期</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* 公开状态 */}
            <FormField
              control={form.control}
              name="isPublic"
              render={({ field }) => (
                <FormItem className="flex flex-row items-start space-x-3 space-y-0">
                  <FormControl>
                    <Checkbox
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <div className="space-y-1 leading-none">
                    <FormLabel>公开</FormLabel>
                    <FormDescription>
                      勾选后此记录将对所有人可见
                    </FormDescription>
                  </div>
                </FormItem>
              )}
            />
          </div>

          {/* 操作按钮 */}
          <div className="flex justify-end gap-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={loading}
            >
              取消
            </Button>

            {mode === 'create' && (
              <Button
                type="button"
                variant="outline"
                onClick={handleSaveAndContinue}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    保存中...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    保存并继续
                  </>
                )}
              </Button>
            )}

            <Button type="submit" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {mode === 'edit' ? '更新中...' : '创建中...'}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {mode === 'edit' ? '更新' : '创建'}
                </>
              )}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}

// ============ 使用示例 ============
/**
 * 新增页面 (app/your-path/new/page.tsx):
 * 
 * export default function NewPage() {
 *   return <FormPageTemplate mode="create" />
 * }
 */

/**
 * 编辑页面 (app/your-path/[id]/edit/page.tsx):
 * 
 * export default async function EditPage({ params }: { params: Promise<{ id: string }> }) {
 *   const { id } = await params
 *   return <FormPageTemplate id={id} mode="edit" />
 * }
 */
