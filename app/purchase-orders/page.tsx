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

import { useState, useEffect, useMemo, useCallback } from "react"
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
import { Search, Plus, Calendar as CalendarIcon, Filter, ChevronLeft, ChevronRight, Package, FileSpreadsheet } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { MainLayout } from "@/components/layout/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

// ==================== 配置区域 ====================

const CONFIG = {
  // 页面基本信息
  title: "采购订单",
  createButtonText: "新建",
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
  // ✅ 使用 useMemo 缓存 supabase 实例，避免重复创建
  const supabase = useMemo(() => createClient(), [])
  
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
  }, [supabase])

  // ✅ 使用 useCallback 缓存 loadData 函数
  const loadData = useCallback(async () => {
    const startTime = performance.now()
    setLoading(true)
    try {
      // 构建查询，包含关联的项目和RFQ信息
      let query = supabase
        .from(config.table)
        .select(`
          *,
          projects(id, name),
          rfqs(id, rfq_number)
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

      // 统计每个RFQ的不同供应商数量（用于标识混合采购）
      const rfqSupplierCounts = new Map<string, Set<string>>();
      (results || []).forEach((row: any) => {
        if (row.rfq_id && row.supplier_id) {
          if (!rfqSupplierCounts.has(row.rfq_id)) {
            rfqSupplierCounts.set(row.rfq_id, new Set());
          }
          rfqSupplierCounts.get(row.rfq_id)!.add(row.supplier_id);
        }
      });

      // 转换数据，添加项目名称和RFQ信息
      const transformedData = (results || []).map((row: any) => ({
        ...row,
        project_name: row.projects?.name || null,
        rfq_number: row.rfqs?.rfq_number || null,
        is_mixed_procurement: row.rfq_id ? (rfqSupplierCounts.get(row.rfq_id)?.size || 0) > 1 : false,
      }))

      setData(transformedData)
      setTotalCount(count || 0)
      
      // ✅ 性能日志
      const endTime = performance.now()
      console.log(`📊 Purchase Orders loaded in ${(endTime - startTime).toFixed(0)}ms`)
    } catch (error: any) {
      console.error("Error loading data:", error)
      console.error("Error details:", {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code
      })
      setData([])
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }, [supabase, searchTerm, selectedStatus, filters, sortField, sortDirection, currentPage])

  // ✅ useEffect 只依赖 loadData
  useEffect(() => {
    void loadData()
  }, [loadData])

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
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">{config.title}</h1>
              <p className="text-muted-foreground mt-1">管理所有采购订单</p>
            </div>
            <Button onClick={() => router.push(config.createRoute)} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              {config.createButtonText}
            </Button>
          </div>
        </div>

        {/* 状态标签 */}
        {config.statusTabs.enabled && (
          <div className="flex gap-2 flex-wrap mb-6">
            {config.statusTabs.options.map((option) => (
              <Button
                key={option.value}
                variant={selectedStatus === option.value ? "default" : "outline"}
                size="sm"
                onClick={() => {
                  setSelectedStatus(option.value)
                  setCurrentPage(1)
                }}
              >
                {option.label}
              </Button>
            ))}
          </div>
        )}

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>采购订单列表</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Search & Filters */}
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-wrap items-center gap-4">
                {/* 搜索框 */}
                {config.search.enabled && (
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={config.search.placeholder}
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value)
                        setCurrentPage(1)
                      }}
                      className="pl-10"
                    />
                  </div>
                )}

                {/* 筛选器 */}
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
                          <SelectTrigger className={cn("w-[180px]", hasIcon && "pl-10")}>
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
                          <Button variant="outline" size="sm" className="justify-start text-left font-normal">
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
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.length === 0}
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  导出
                </Button>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  {config.columns.map((column) => (
                    <TableHead
                      key={column.key}
                      className={cn(
                        "font-semibold",
                        column.sortable && "cursor-pointer hover:bg-muted"
                      )}
                      onClick={() => column.sortable && handleSort(column.key)}
                    >
                      <div className="flex items-center gap-2">
                        {column.label}
                        {column.sortable && sortField === column.key && (
                          <span className="text-primary">{sortDirection === "asc" ? "↑" : "↓"}</span>
                        )}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={config.columns.length} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        <p className="text-muted-foreground">加载中...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={config.columns.length} className="text-center py-12">
                      <p className="text-muted-foreground">暂无数据</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((row) => (
                    <TableRow 
                      key={row[config.idField]} 
                      className="hover:bg-muted/50 cursor-pointer"
                      onClick={() => router.push(`/purchase-orders/${row.id}`)}
                    >
                      {config.columns.map((column) => (
                        <TableCell key={column.key}>
                          {typeof column.render === 'function'
                            ? (column as any).render(row[column.key], row)
                            : row[column.key] || "-"}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>

            {/* Pagination */}
            {totalPages > 0 && (
              <div className="flex items-center justify-between pt-6 mt-6 border-t">
                <div className="text-sm text-muted-foreground">
                  显示 <span className="font-medium text-foreground">{startItem}</span> 到{" "}
                  <span className="font-medium text-foreground">{endItem}</span>，共{" "}
                  <span className="font-medium text-foreground">{totalCount}</span> 条
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    上一页
                  </Button>
                  <div className="flex items-center gap-1">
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
                          variant={currentPage === pageNum ? "default" : "outline"}
                          size="sm"
                          onClick={() => setCurrentPage(pageNum)}
                          className="w-8"
                        >
                          {pageNum}
                        </Button>
                      )
                    })}
                    {totalPages > 5 && currentPage < totalPages - 2 && (
                      <span className="flex h-8 w-8 items-center justify-center text-sm">...</span>
                    )}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentPage(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    下一页
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}

