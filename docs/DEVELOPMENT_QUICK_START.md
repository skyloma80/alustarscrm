# 🚀 ExportCRM 快速开发指南

> 帮助开发者快速上手，提供代码模板和最佳实践

---

## 📁 项目结构

```
app/
├── [module]/              # 功能模块
│   ├── page.tsx          # 列表页
│   ├── [id]/
│   │   ├── page.tsx      # 详情页
│   │   └── edit/
│   │       └── page.tsx  # 编辑页
│   └── new/
│       └── page.tsx      # 新建页
├── api/                   # API 路由
└── layout.tsx            # 根布局

components/
├── ui/                    # 基础 UI 组件（shadcn/ui）
├── forms/                 # 表单组件
├── templates/             # 页面模板
└── [feature]/             # 功能组件

lib/
├── supabase/             # Supabase 客户端
├── utils/                # 工具函数
└── types/                # TypeScript 类型

supabase/
├── migrations/           # 数据库迁移
└── seeds/                # 种子数据
```

---

## 🎨 创建新功能模块的步骤

### Step 1: 创建数据库表（如需要）

在 `supabase/migrations/` 创建新的迁移文件：

```sql
-- supabase/migrations/011_create_quotations.sql

CREATE TABLE IF NOT EXISTS public.quotations (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    quotation_number TEXT NOT NULL UNIQUE,
    project_id TEXT REFERENCES public.projects(id),
    customer_id TEXT REFERENCES public.customers(id),
    status TEXT DEFAULT 'Draft',
    total_amount DECIMAL(15, 2) DEFAULT 0,
    currency TEXT DEFAULT 'USD',
    valid_until TIMESTAMPTZ,
    notes TEXT,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 添加 RLS 策略
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view quotations"
    ON public.quotations FOR SELECT
    USING (auth.role() = 'authenticated');

CREATE POLICY "Users can create quotations"
    ON public.quotations FOR INSERT
    WITH CHECK (auth.role() = 'authenticated');

-- 创建触发器
CREATE TRIGGER update_quotations_updated_at
    BEFORE UPDATE ON public.quotations
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 创建索引
CREATE INDEX idx_quotations_customer_id ON public.quotations(customer_id);
CREATE INDEX idx_quotations_project_id ON public.quotations(project_id);
```

### Step 2: 定义 TypeScript 类型

在 `lib/types/` 创建类型定义：

```typescript
// lib/types/quotation.ts

export interface Quotation {
  id: string
  quotation_number: string
  project_id?: string
  customer_id: string
  customer_name: string
  status: QuotationStatus
  total_amount: number
  currency: string
  valid_until?: string
  notes?: string
  created_by: string
  created_at: string
  updated_at: string
}

export type QuotationStatus = 'Draft' | 'Sent' | 'Approved' | 'Rejected' | 'Expired'

export interface QuotationItem {
  id: string
  quotation_id: string
  product_id?: string
  product_name: string
  description?: string
  quantity: number
  unit: string
  unit_price: number
  total_price: number
}

export interface CreateQuotationInput {
  project_id?: string
  customer_id: string
  currency?: string
  valid_until?: string
  notes?: string
  items: Omit<QuotationItem, 'id' | 'quotation_id'>[]
}
```

### Step 3: 创建列表页

```typescript
// app/quotations/page.tsx

"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Plus, Search, Filter } from "lucide-react"
import type { Quotation } from "@/lib/types/quotation"

export default function QuotationsPage() {
  const router = useRouter()
  const supabase = createClient()
  const [quotations, setQuotations] = useState<Quotation[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")

  useEffect(() => {
    loadQuotations()
  }, [])

  async function loadQuotations() {
    try {
      setLoading(true)
      let query = supabase
        .from("quotations")
        .select(`
          *,
          customers:customer_id (name),
          projects:project_id (name)
        `)
        .order("created_at", { ascending: false })

      if (searchTerm) {
        query = query.or(`quotation_number.ilike.%${searchTerm}%,notes.ilike.%${searchTerm}%`)
      }

      const { data, error } = await query

      if (error) throw error
      setQuotations(data || [])
    } catch (error) {
      console.error("Error loading quotations:", error)
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      Draft: "secondary",
      Sent: "default",
      Approved: "default",
      Rejected: "destructive",
      Expired: "outline",
    }
    return <Badge variant={variants[status] || "default"}>{status}</Badge>
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Quotations</h1>
          <p className="text-muted-foreground">Manage customer quotations</p>
        </div>
        <Button onClick={() => router.push("/quotations/new")}>
          <Plus className="mr-2 h-4 w-4" />
          New Quotation
        </Button>
      </div>

      {/* Search and Filters */}
      <div className="flex gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search quotations..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline">
          <Filter className="mr-2 h-4 w-4" />
          Filter
        </Button>
      </div>

      {/* Table */}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Quotation Number</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Project</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Valid Until</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                </TableCell>
              </TableRow>
            ) : quotations.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8">
                  No quotations found
                </TableCell>
              </TableRow>
            ) : (
              quotations.map((quotation) => (
                <TableRow
                  key={quotation.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => router.push(`/quotations/${quotation.id}`)}
                >
                  <TableCell className="font-medium">
                    {quotation.quotation_number}
                  </TableCell>
                  <TableCell>{quotation.customer_name}</TableCell>
                  <TableCell>{quotation.project_id || "-"}</TableCell>
                  <TableCell>
                    {quotation.currency} {quotation.total_amount.toLocaleString()}
                  </TableCell>
                  <TableCell>
                    {quotation.valid_until
                      ? new Date(quotation.valid_until).toLocaleDateString()
                      : "-"}
                  </TableCell>
                  <TableCell>{getStatusBadge(quotation.status)}</TableCell>
                  <TableCell>
                    {new Date(quotation.created_at).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
```

### Step 4: 创建详情页

```typescript
// app/quotations/[id]/page.tsx

import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Pencil, Download, Send } from "lucide-react"

export default async function QuotationDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()

  const { data: quotation, error } = await supabase
    .from("quotations")
    .select(`
      *,
      customers:customer_id (
        id,
        name,
        email,
        phone
      ),
      projects:project_id (
        id,
        name,
        project_number
      ),
      quotation_items (
        id,
        product_name,
        description,
        quantity,
        unit,
        unit_price,
        total_price
      )
    `)
    .eq("id", params.id)
    .single()

  if (error || !quotation) {
    notFound()
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{quotation.quotation_number}</h1>
          <p className="text-muted-foreground">
            Customer: {quotation.customers?.name}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline">
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
          <Button variant="outline">
            <Send className="mr-2 h-4 w-4" />
            Send to Customer
          </Button>
          <Button>
            <Pencil className="mr-2 h-4 w-4" />
            Edit
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <Badge>{quotation.status}</Badge>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Total Amount</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {quotation.currency} {quotation.total_amount.toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Valid Until</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg">
              {quotation.valid_until
                ? new Date(quotation.valid_until).toLocaleDateString()
                : "N/A"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Created Date</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-lg">
              {new Date(quotation.created_at).toLocaleDateString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="items" className="space-y-4">
        <TabsList>
          <TabsTrigger value="items">Items</TabsTrigger>
          <TabsTrigger value="details">Details</TabsTrigger>
          <TabsTrigger value="history">History</TabsTrigger>
        </TabsList>

        <TabsContent value="items" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Quotation Items</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Items table here */}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="details">
          <Card>
            <CardHeader>
              <CardTitle>Quotation Details</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Details here */}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>Activity History</CardTitle>
            </CardHeader>
            <CardContent>
              {/* History timeline here */}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
```

### Step 5: 创建新建/编辑表单

```typescript
// app/quotations/new/page.tsx

"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"

const quotationSchema = z.object({
  customer_id: z.string().min(1, "Customer is required"),
  project_id: z.string().optional(),
  currency: z.string().default("USD"),
  valid_until: z.string().optional(),
  notes: z.string().optional(),
})

type QuotationFormData = z.infer<typeof quotationSchema>

export default function NewQuotationPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)

  const form = useForm<QuotationFormData>({
    resolver: zodResolver(quotationSchema),
    defaultValues: {
      currency: "USD",
    },
  })

  async function onSubmit(data: QuotationFormData) {
    try {
      setLoading(true)

      // Generate quotation number
      const quotationNumber = `QT-${Date.now()}`

      const { data: quotation, error } = await supabase
        .from("quotations")
        .insert({
          quotation_number: quotationNumber,
          ...data,
        })
        .select()
        .single()

      if (error) throw error

      toast.success("Quotation created successfully")
      router.push(`/quotations/${quotation.id}`)
    } catch (error) {
      console.error("Error creating quotation:", error)
      toast.error("Failed to create quotation")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="container mx-auto py-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold">New Quotation</h1>
          <p className="text-muted-foreground">Create a new customer quotation</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Quotation Information</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="customer_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer *</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select customer" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {/* Load customers dynamically */}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Currency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="USD">USD</SelectItem>
                          <SelectItem value="EUR">EUR</SelectItem>
                          <SelectItem value="CNY">CNY</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="valid_until"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Valid Until</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notes</FormLabel>
                      <FormControl>
                        <Textarea {...field} rows={4} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => router.back()}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading ? "Creating..." : "Create Quotation"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
```

---

## 🛠️ 常用代码片段

### 1. Supabase 查询

```typescript
// 基本查询
const { data, error } = await supabase
  .from("table_name")
  .select("*")

// 关联查询
const { data, error } = await supabase
  .from("orders")
  .select(`
    *,
    customers:customer_id (name, email),
    order_items (product_name, quantity, unit_price)
  `)

// 筛选和排序
const { data, error } = await supabase
  .from("customers")
  .select("*")
  .eq("status", "Active")
  .order("created_at", { ascending: false })
  .limit(10)

// 搜索
const { data, error } = await supabase
  .from("products")
  .select("*")
  .or(`name.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%`)
```

### 2. Toast 通知

```typescript
import { toast } from "sonner"

// 成功
toast.success("Operation completed successfully")

// 错误
toast.error("Something went wrong")

// 警告
toast.warning("Please review your input")

// 信息
toast.info("Additional information")
```

### 3. 加载状态

```typescript
const [loading, setLoading] = useState(true)

// 使用
{loading ? (
  <div className="flex justify-center py-8">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
) : (
  // 内容
)}
```

---

## 📚 参考资源

- **组件文档**: `/components/templates/QUICK_REFERENCE.md`
- **数据库 Schema**: `/supabase/migrations/001_initial_schema_complete.sql`
- **现有页面参考**:
  - 列表页: `app/customers/page.tsx`
  - 详情页: `app/projects/[id]/page.tsx`
  - 表单: `app/customers/new/page.tsx`

---

**最后更新**: 2024年
