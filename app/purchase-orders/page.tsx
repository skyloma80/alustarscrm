/**
 * 📋 采购订单列表页面
 * 
 * 功能特性：
 * - ✅ 搜索功能（PO编号、供应商名称）
 * - ✅ 多筛选器（供应商、项目、日期范围）
 * - ✅ 状态标签筛选
 * - ✅ 表格显示
 * - ✅ 分页
 * - ✅ 排序
 * - ✅ 操作按钮（查看、编辑）
 */

"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Search, Plus, Eye, Edit, Calendar as CalendarIcon, Filter, ChevronLeft, ChevronRight, Package } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { MainLayout } from "@/components/layout/main-layout"
import Link from "next/link"

// ==================== 配置区域 ====================

const CONFIG = {
  // 页面基本信息
  title: "采购订单",
  createButtonText: "新建采购订单",
  createRoute: "/purchase-orders/new", // 跳转到新建采购订单页面
  
  // Supabase 表配置
  table: "purchase_orders",
  
  // 主键字段
  idField: "id",
  
  // 搜索配置
  search: {
    enabled: true,
    placeholder: "搜索 PO 编号或供应商名称",
    fields: ["po_number", "supplier_name"],
  },
  
  // 状态标签配置
  statusTabs: {
    enabled: true,
    field: "status",
    options: [
      { value: "all", label: "全部状态" },
      { value: "Draft", label: "草稿" },
      { value: "Sent", label: "已发送" },
      { value: "Confirmed", label: "已确认" },
      { value: "Processing", label: "处理中" },
      { value: "Shipped", label: "已发货" },
      { value: "Delivered", label: "已交付" },
      { value: "Completed", label: "已完成" },
      { value: "Cancelled", label: "已取消" },
    ],
  },
  
  // 筛选器配置
  filters: [
    {
      type: "select" as const,
      field: "supplier_id",
      label: "筛选供应商",
      placeholder: "全部供应商",
      icon: Filter,
      relation: {
        table: "suppliers",
        valueField: "id",
        labelField: "name",
      },
    },
    {
      type: "select" as const,
      field: "project_id",
      label: "筛选项目",
      placeholder: "全部项目",
      icon: Filter,
      relation: {
        table: "projects",
        valueField: "id",
        labelField: "name",
      },
    },
  ],
  
  // 表格列配置
  columns: [
    {
      key: "po_number",
      label: "PO 编号",
      sortable: true,
      render: (value: string, row: any) => (
        <span className="font-medium text-blue-600">{value}</span>
      ),
    },
    {
      key: "project_name",
      label: "项目",
      sortable: false,
      render: (value: string, row: any) => {
        if (!row.project_id) return <span>-</span>
        return (
          <Link
            href={`/projects/${row.project_id}`}
            className="text-primary hover:underline"
          >
            {value || "-"}
          </Link>
        )
      },
    },
    {
      key: "rfq_number",
      label: "来源RFQ",
      sortable: false,
      render: (value: string, row: any) => {
        if (!value) return <span className="text-muted-foreground">-</span>;
        return (
          <div className="flex items-center gap-2">
            <Link
              href={`/rfqs/${row.rfq_id}`}
              className="text-primary hover:underline font-medium"
            >
              {value}
            </Link>
            {row.is_mixed_procurement && (
              <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                混合采购
              </Badge>
            )}
          </div>
        );
      },
    },
    {
      key: "supplier_name",
      label: "供应商",
      sortable: true,
      render: (value: string, row: any) => {
        if (!row.supplier_id) return <span>{value || "-"}</span>
        return (
          <Link
            href={`/suppliers/${row.supplier_id}`}
            className="text-primary hover:underline"
          >
            {value || "-"}
          </Link>
        )
      },
    },
    {
      key: "order_date",
      label: "订单日期",
      sortable: true,
      render: (value: string) => value ? format(new Date(value), "yyyy-MM-dd") : "-",
    },
    {
      key: "expected_delivery_date",
      label: "预计交货日期",
      sortable: true,
      render: (value: string) => value ? format(new Date(value), "yyyy-MM-dd") : "-",
    },
    {
      key: "grand_total",
      label: "总金额",
      sortable: true,
      render: (value: number) => {
        return new Intl.NumberFormat('zh-CN', {
          style: 'currency',
          currency: 'CNY',
        }).format(value || 0)
      },
    },
    {
      key: "status",
      label: "状态",
      sortable: true,
      render: (value: string) => {
        const statusColors: Record<string, string> = {
          Draft: "bg-gray-100 text-gray-800",
          Sent: "bg-blue-100 text-blue-800",
          Confirmed: "bg-green-100 text-green-800",
          Processing: "bg-yellow-100 text-yellow-800",
          Shipped: "bg-purple-100 text-purple-800",
          Delivered: "bg-cyan-100 text-cyan-800",
          Completed: "bg-green-100 text-green-800",
          Cancelled: "bg-red-100 text-red-800",
        }
        const statusLabels: Record<string, string> = {
          Draft: "草稿",
          Sent: "已发送",
          Confirmed: "已确认",
          Processing: "处理中",
          Shipped: "已发货",
          Delivered: "已交付",
          Completed: "已完成",
          Cancelled: "已取消",
        }
        return (
          <Badge className={cn("", statusColors[value] || "bg-gray-100 text-gray-800")}>
            {statusLabels[value] || value}
          </Badge>
        )
      },
    },
  ],
  
  // 操作按钮配置
  actions: [
    {
      icon: Eye,
      label: "查看",
      href: (row: any) => `/purchase-orders/${row.id}`,
      variant: "ghost" as const,
      show: (row: any) => true, // 总是显示查看按钮
    },
    {
      icon: Edit,
      label: "编辑",
      href: (row: any) => `/purchase-orders/${row.id}/edit`,
      variant: "ghost" as const,
      show: (row: any) => row.status === "Draft", // 只有草稿状态才能编辑
    },
  ],
  
  // 分页配置
  pagination: {
    pageSize: 10,
    pageSizeOptions: [10, 20, 50, 100],
  },
  
  // 默认排序
  defaultSort: {
    field: "created_at",
    direction: "desc" as const,
  },
}

// ==================== 组件实现 ====================

interface ListPageTemplateProps {
  config?: typeof CONFIG
}

export default function PurchaseOrdersPage({ config = CONFIG }: ListPageTemplateProps) {
  const router = useRouter()
  const supabase = createClient()
  
  // 状态管理
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [filters, setFilters] = useState<Record<string, any>>({})
  const [sortField, setSortField] = useState(config.defaultSort.field)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">(config.defaultSort.direction as "asc" | "desc")
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [filterOptions, setFilterOptions] = useState<Record<string, any[]>>({})

  // 加载筛选器选项（关联表数据）
  useEffect(() => {
    const loadFilterOptions = async () => {
      for (const filter of config.filters) {
        if (filter.type === "select" && filter.relation) {
          const { data } = await supabase
            .from(filter.relation.table)
            .select(`${filter.relation.valueField}, ${filter.relation.labelField}`)
            .order(filter.relation.labelField)
          
          if (data) {
            setFilterOptions(prev => ({
              ...prev,
              [filter.field]: data,
            }))
          }
        }
      }
    }
    loadFilterOptions()
  }, [])

  // 加载数据
  useEffect(() => {
    loadData()
  }, [searchTerm, selectedStatus, filters, sortField, sortDirection, currentPage])

  const loadData = async () => {
    setLoading(true)
    try {
      // 构建查询，包含关联的项目和RFQ信息
      let query = supabase
        .from(config.table)
        .select(`
          *,
          projects(id, name),
          rfqs:rfq_id(id, rfq_number)
        `, { count: "exact" })

      // 搜索
      if (searchTerm && config.search.enabled) {
        const searchConditions = config.search.fields
          .map(field => `${field}.ilike.%${searchTerm}%`)
          .join(",")
        query = query.or(searchConditions)
      }

      // 状态筛选
      if (selectedStatus !== "all" && config.statusTabs.enabled) {
        query = query.eq(config.statusTabs.field, selectedStatus)
      }

      // 其他筛选器
      Object.entries(filters).forEach(([field, value]) => {
        if (value) {
          if (Array.isArray(value)) {
            // 日期范围
            if (value[0]) query = query.gte(field, value[0])
            if (value[1]) query = query.lte(field, value[1])
          } else {
            query = query.eq(field, value)
          }
        }
      })

      // 排序
      query = query.order(sortField, { ascending: sortDirection === "asc" })

      // 分页
      const from = (currentPage - 1) * config.pagination.pageSize
      const to = from + config.pagination.pageSize - 1
      query = query.range(from, to)

      const { data: results, error, count } = await query

      if (error) throw error

      // 统计每个RFQ关联的订单数量（用于标识混合采购）
      const rfqOrderCounts = new Map<string, number>();
      (results || []).forEach((row: any) => {
        if (row.rfq_id) {
          rfqOrderCounts.set(row.rfq_id, (rfqOrderCounts.get(row.rfq_id) || 0) + 1);
        }
      });

      // 转换数据，添加项目名称和RFQ信息
      const transformedData = (results || []).map((row: any) => ({
        ...row,
        project_name: row.projects?.name || null,
        rfq_number: row.rfqs?.rfq_number || null,
        is_mixed_procurement: row.rfq_id && (rfqOrderCounts.get(row.rfq_id) || 0) > 1,
      }))

      setData(transformedData)
      setTotalCount(count || 0)
    } catch (error) {
      console.error("Error loading data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc")
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }

  const totalPages = Math.ceil(totalCount / config.pagination.pageSize)
  const startItem = (currentPage - 1) * config.pagination.pageSize + 1
  const endItem = Math.min(currentPage * config.pagination.pageSize, totalCount)

  return (
    <MainLayout>
      <div className="p-8">
        {/* 页面标题和创建按钮 */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <Package className="h-8 w-8 text-primary" />
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
              {config.title}
            </h1>
          </div>
          <Button
            onClick={() => router.push(config.createRoute)}
            className="flex h-10 items-center justify-center gap-2"
          >
            <Plus className="h-4 w-4" />
            <span>{config.createButtonText}</span>
          </Button>
        </div>

        {/* Card containing Toolbar and Table */}
        <div className="rounded-xl border border-border bg-card shadow-sm">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-4">
            {/* 搜索框 */}
            {config.search.enabled && (
              <div className="relative w-full max-w-sm">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Search className="h-4 w-4 text-muted-foreground" />
                </div>
                <Input
                  className="w-full pl-10 h-10 bg-background"
                  placeholder={config.search.placeholder}
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setCurrentPage(1)
                  }}
                />
              </div>
            )}

            {/* 动态筛选器 */}
            {config.filters.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {config.filters.map((filter, filterIndex) => {
                  if (filter.type === "select") {
                    const options = filterOptions[filter.field] || []
                    const IconComponent = "icon" in filter ? filter.icon : null
                    const hasIcon = !!IconComponent
                    return (
                      <div key={`filter-${filterIndex}-${filter.field}`} className="relative">
                        {hasIcon && IconComponent && (
                          <IconComponent className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4 z-10" />
                        )}
                        <Select
                          value={filters[filter.field] || undefined}
                          onValueChange={(value) => {
                            setFilters({ ...filters, [filter.field]: value === "__all__" ? null : value })
                            setCurrentPage(1)
                          }}
                        >
                          <SelectTrigger className={cn("h-10", hasIcon && "pl-10")}>
                            <SelectValue placeholder={filter.placeholder} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__all__">全部</SelectItem>
                            {options.map((option: any) => (
                              <SelectItem
                                key={option[filter.relation!.valueField]}
                                value={String(option[filter.relation!.valueField])}
                              >
                                {option[filter.relation!.labelField]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )
                  }

                  if (filter.type === "dateRange") {
                    const IconComponent = "icon" in filter ? filter.icon : null
                    return (
                      <Popover key={`filter-${filterIndex}-${filter.field}`}>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className="h-10 justify-start text-left font-normal">
                            {IconComponent && <IconComponent className="mr-2 h-4 w-4" />}
                            {filters[filter.field]?.[0]
                              ? `${format(new Date(filters[filter.field][0]), "PP")} - ${
                                  filters[filter.field][1]
                                    ? format(new Date(filters[filter.field][1]), "PP")
                                    : "..."
                                }`
                              : filter.label}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="range"
                            selected={{
                              from: filters[filter.field]?.[0]
                                ? new Date(filters[filter.field][0])
                                : undefined,
                              to: filters[filter.field]?.[1]
                                ? new Date(filters[filter.field][1])
                                : undefined,
                            }}
                            onSelect={(range) => {
                              setFilters({
                                ...filters,
                                [filter.field]: range?.from
                                  ? [range.from.toISOString(), range?.to?.toISOString() || null]
                                  : null,
                              })
                              setCurrentPage(1)
                            }}
                            numberOfMonths={2}
                          />
                        </PopoverContent>
                      </Popover>
                    )
                  }

                  return null
                })}
              </div>
            )}

            {/* 如果没有筛选器，显示一个占位符来保持布局 */}
            {config.filters.length === 0 && !config.search.enabled && <div />}
          </div>

          {/* 状态标签 - 在工具栏下方，卡片内部 */}
          {config.statusTabs.enabled && (
            <div className="flex gap-2 flex-wrap px-4 pt-4 pb-4 border-b border-border">
              {config.statusTabs.options.map((option) => (
                <Button
                  key={option.value}
                  variant={selectedStatus === option.value ? "default" : "outline"}
                  onClick={() => {
                    setSelectedStatus(option.value)
                    setCurrentPage(1)
                  }}
                  className="rounded-full h-8"
                >
                  {option.label}
                </Button>
              ))}
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  {config.columns.map((column) => (
                    <TableHead
                      key={column.key}
                      className={cn(
                        "px-6 py-3 text-xs font-medium text-muted-foreground",
                        column.sortable && "cursor-pointer hover:bg-muted/70"
                      )}
                      onClick={() => column.sortable && handleSort(column.key)}
                    >
                      <div className="flex items-center gap-2">
                        {column.label}
                        {column.sortable && sortField === column.key && (
                          <span>{sortDirection === "asc" ? "↑" : "↓"}</span>
                        )}
                      </div>
                    </TableHead>
                  ))}
                  {config.actions.length > 0 && (
                    <TableHead className="px-6 py-3 text-xs font-medium text-muted-foreground text-right">
                      操作
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell
                      colSpan={config.columns.length + (config.actions.length > 0 ? 1 : 0)}
                      className="px-6 py-4 text-center"
                    >
                      加载中...
                    </TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={config.columns.length + (config.actions.length > 0 ? 1 : 0)}
                      className="px-6 py-4 text-center"
                    >
                      暂无数据
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((row) => (
                    <TableRow key={row[config.idField]} className="hover:bg-muted/50">
                      {config.columns.map((column) => (
                        <TableCell key={column.key} className="px-6 py-4">
                          {column.render
                            ? (column as any).render(row[column.key], row)
                            : row[column.key] || "-"}
                        </TableCell>
                      ))}
                      {config.actions.length > 0 && (
                        <TableCell className="px-6 py-4">
                          <div className="flex gap-2 justify-end">
                            {config.actions
                              .filter((action) => {
                                // 如果定义了 show 函数，使用它来判断是否显示
                                if (typeof (action as any).show === 'function') {
                                  return (action as any).show(row)
                                }
                                // 否则默认显示
                                return true
                              })
                              .map((action, index) => {
                                // 如果是第一个操作且只有查看操作，使用链接样式
                                if (index === 0 && config.actions.length === 1 && action.label === "查看") {
                                  return (
                                    <Button
                                      key={index}
                                      variant="link"
                                      className="font-medium text-primary hover:underline p-0 h-auto"
                                      onClick={() => router.push(action.href(row))}
                                    >
                                      查看详情
                                    </Button>
                                  )
                                }
                                const ActionIcon = action.icon
                                return (
                                  <Button
                                    key={index}
                                    variant={action.variant}
                                    size="sm"
                                    onClick={() => router.push(action.href(row))}
                                    title={action.label}
                                  >
                                    <ActionIcon className="h-4 w-4" />
                                  </Button>
                                )
                              })}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 0 && (
            <nav
              aria-label="Table navigation"
              className="flex items-center justify-between p-4 border-t border-border"
            >
              <span className="text-sm font-normal text-muted-foreground">
                显示 <span className="font-semibold text-foreground">{startItem}</span> 到{" "}
                <span className="font-semibold text-foreground">{endItem}</span>，共{" "}
                <span className="font-semibold text-foreground">{totalCount}</span> 条
              </span>
              <div className="flex items-center justify-center gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum: number
                  if (totalPages <= 5) {
                    pageNum = i + 1
                  } else if (currentPage <= 3) {
                    pageNum = i + 1
                  } else if (currentPage >= totalPages - 2) {
                    pageNum = totalPages - 4 + i
                  } else {
                    pageNum = currentPage - 2 + i
                  }

                  if (pageNum > totalPages) return null

                  return (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "secondary" : "ghost"}
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </Button>
                  )
                })}
                {totalPages > 5 && currentPage < totalPages - 2 && (
                  <span className="flex h-9 w-9 items-center justify-center text-sm">...</span>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </nav>
          )}
        </div>
      </div>
    </MainLayout>
  )
}

