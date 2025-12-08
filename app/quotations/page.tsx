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
import { Search, Plus, Calendar as CalendarIcon, Filter, FileSpreadsheet } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { MainLayout } from "@/components/layout/main-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const CONFIG = {
  title: "报价单管理",
  createButtonText: "新建",
  createRoute: "/quotations/new",
  table: "quotations",
  idField: "id",
  
  search: {
    enabled: true,
    placeholder: "Search QTN number or customer name",
    fields: ["quotation_number", "customer_name"],
  },
  
  statusTabs: {
    enabled: true,
    field: "status",
    options: [
      { value: "all", label: "All Status" },
      { value: "Draft", label: "Draft" },
      { value: "Sent", label: "Sent" },
      { value: "Accepted", label: "Accepted" },
      { value: "Rejected", label: "Rejected" },
      { value: "Expired", label: "Expired" },
    ],
  },
  
  filters: [
    {
      type: "select" as const,
      field: "customer_id",
      label: "Filter Customer",
      placeholder: "All Customers",
      icon: Filter,
      relation: {
        table: "customers",
        valueField: "id",
        labelField: "name",
      },
    },
    {
      type: "select" as const,
      field: "project_id",
      label: "Filter Project",
      placeholder: "All Projects",
      icon: Filter,
      relation: {
        table: "projects",
        valueField: "id",
        labelField: "name",
      },
    },
  ],
  
  columns: [
    {
      key: "quotation_number",
      label: "QTN No.",
      sortable: true,
      render: (value: string) => (
        <span className="font-medium text-blue-600">{value}</span>
      ),
    },
    {
      key: "project_name",
      label: "Project",
      sortable: false,
    },
    {
      key: "customer_name",
      label: "Customer",
      sortable: true,
    },
    {
      key: "version",
      label: "Version",
      sortable: true,
      render: (value: number) => (
        <Badge variant="outline">v{value}</Badge>
      ),
    },
    {
      key: "final_amount",
      label: "Amount",
      sortable: true,
      render: (value: number, row: any) => {
        const currency = row.currency || "USD"
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency: currency,
        }).format(value || 0)
      },
    },
    {
      key: "validity_days",
      label: "Validity",
      sortable: true,
      render: (value: number) => `${value || 0} days`,
    },
    {
      key: "sent_at",
      label: "Sent At",
      sortable: true,
      render: (value: string) => value ? format(new Date(value), "yyyy-MM-dd") : "-",
    },
    {
      key: "status",
      label: "Status",
      sortable: true,
      render: (value: string) => {
        const statusColors: Record<string, string> = {
          Draft: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
          Sent: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
          Accepted: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
          Rejected: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
          Expired: "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200",
        }
        return (
          <Badge className={cn("", statusColors[value] || "bg-gray-100 text-gray-800")}>
            {value || "Draft"}
          </Badge>
        )
      },
    },
  ],
  
  pagination: {
    pageSize: 10,
  },
  
  defaultSort: {
    field: "created_at",
    direction: "desc" as const,
  },
}

export default function QuotationsPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [filters, setFilters] = useState<Record<string, any>>({})
  const [sortField, setSortField] = useState(CONFIG.defaultSort.field)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">(CONFIG.defaultSort.direction)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [filterOptions, setFilterOptions] = useState<Record<string, any[]>>({})

  useEffect(() => {
    const loadFilterOptions = async () => {
      for (const filter of CONFIG.filters) {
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

  useEffect(() => {
    loadData()
  }, [searchTerm, selectedStatus, filters, sortField, sortDirection, currentPage])

  const loadData = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from(CONFIG.table)
        .select(`
          *,
          projects(id, name)
        `, { count: "exact" })

      if (searchTerm && CONFIG.search.enabled) {
        const searchConditions = CONFIG.search.fields
          .map(field => `${field}.ilike.%${searchTerm}%`)
          .join(",")
        query = query.or(searchConditions)
      }

      if (selectedStatus !== "all" && CONFIG.statusTabs.enabled) {
        query = query.eq(CONFIG.statusTabs.field, selectedStatus)
      }

      Object.entries(filters).forEach(([field, value]) => {
        if (value) {
          if (Array.isArray(value)) {
            if (value[0]) query = query.gte(field, value[0])
            if (value[1]) query = query.lte(field, value[1])
          } else {
            query = query.eq(field, value)
          }
        }
      })

      query = query.order(sortField, { ascending: sortDirection === "asc" })

      const from = (currentPage - 1) * CONFIG.pagination.pageSize
      const to = from + CONFIG.pagination.pageSize - 1
      query = query.range(from, to)

      const { data: results, error, count } = await query

      if (error) throw error

      const transformedData = (results || []).map((row: any) => ({
        ...row,
        project_name: row.projects?.name || null,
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

  const totalPages = Math.ceil(totalCount / CONFIG.pagination.pageSize)
  const startItem = (currentPage - 1) * CONFIG.pagination.pageSize + 1
  const endItem = Math.min(currentPage * CONFIG.pagination.pageSize, totalCount)

  return (
    <MainLayout>
      <div className="p-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">{CONFIG.title}</h1>
              <p className="text-muted-foreground mt-1">管理所有报价单</p>
            </div>
            <Button onClick={() => router.push(CONFIG.createRoute)} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              {CONFIG.createButtonText}
            </Button>
          </div>
        </div>

        {CONFIG.statusTabs.enabled && (
          <div className="flex gap-2 flex-wrap mb-6">
            {CONFIG.statusTabs.options.map((option) => (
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

        <Card>
          <CardHeader>
            <CardTitle>报价单列表</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-wrap items-center gap-4">
                {CONFIG.search.enabled && (
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder={CONFIG.search.placeholder}
                      value={searchTerm}
                      onChange={(e) => {
                        setSearchTerm(e.target.value)
                        setCurrentPage(1)
                      }}
                      className="pl-10"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  {CONFIG.filters.map((filter, filterIndex) => {
                    if (filter.type === "select") {
                      const options = filterOptions[filter.field] || []
                      const IconComponent = filter.icon
                      return (
                        <div key={`filter-${filterIndex}`} className="relative">
                          <IconComponent className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4 z-10" />
                          <Select
                            value={filters[filter.field] || undefined}
                            onValueChange={(value) => {
                              setFilters({ ...filters, [filter.field]: value === "__all__" ? null : value })
                              setCurrentPage(1)
                            }}
                          >
                            <SelectTrigger className="w-[180px] pl-10">
                              <SelectValue placeholder={filter.placeholder} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="__all__">All</SelectItem>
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
                    return null
                  })}
                  <Button variant="outline" size="sm" disabled={data.length === 0}>
                    <FileSpreadsheet className="mr-2 h-4 w-4" />
                    导出
                  </Button>
                </div>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  {CONFIG.columns.map((column) => (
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
                    <TableCell colSpan={CONFIG.columns.length} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        <p className="text-muted-foreground">加载中...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={CONFIG.columns.length} className="text-center py-12">
                      <p className="text-muted-foreground">暂无数据</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((row) => (
                    <TableRow 
                      key={row[CONFIG.idField]} 
                      className="hover:bg-muted/50 cursor-pointer"
                      onClick={() => router.push(`/quotations/${row.id}`)}
                    >
                      {CONFIG.columns.map((column) => (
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
