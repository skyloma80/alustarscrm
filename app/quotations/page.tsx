/**
 * 📋 Quotations List Page
 * 
 * Features:
 * - ✅ Search (QTN Number, Customer Name)
 * - ✅ Multiple Filters (Customer, Project, Date Range)
 * - ✅ Status Badge Filter
 * - ✅ Table Display
 * - ✅ Pagination
 * - ✅ Sorting
 * - ✅ Action Buttons (View, Edit)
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
import { Search, Plus, Eye, Edit, Calendar as CalendarIcon, Filter, ChevronLeft, ChevronRight, FileText } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { MainLayout } from "@/components/layout/main-layout"
import Link from "next/link"

// ==================== Configuration ====================

const CONFIG = {
  // Page Info
  title: "Quotations",
  createButtonText: "New QTN",
  createRoute: "/quotations/new",
  
  // Supabase Table Config
  table: "quotations",
  
  // Primary Key Field
  idField: "id",
  
  // Search Config
  search: {
    enabled: true,
    placeholder: "Search QTN number or customer name",
    fields: ["quotation_number", "customer_name"],
  },
  
  // Status Badge Config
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
  
  // Filter Config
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
  
  // Table Columns Config
  columns: [
    {
      key: "quotation_number",
      label: "QTN No.",
      sortable: true,
      render: (value: string, row: any) => (
        <span className="font-medium text-blue-600">{value}</span>
      ),
    },
    {
      key: "project_name",
      label: "Project",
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
      key: "customer_name",
      label: "Customer",
      sortable: true,
      render: (value: string, row: any) => {
        if (!row.customer_id) return <span>{value || "-"}</span>
        return (
          <Link
            href={`/customers/${row.customer_id}`}
            className="text-primary hover:underline"
          >
            {value || "-"}
          </Link>
        )
      },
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
        const statusLabels: Record<string, string> = {
          Draft: "Draft",
          Sent: "Sent",
          Accepted: "Accepted",
          Rejected: "Rejected",
          Expired: "Expired",
        }
        return (
          <Badge className={cn("", statusColors[value] || "bg-gray-100 text-gray-800")}>
            {statusLabels[value] || value}
          </Badge>
        )
      },
    },
  ],
  
  // Action Buttons Config
  actions: [
    {
      icon: Eye,
      label: "View",
      href: (row: any) => `/quotations/${row.id}`,
      variant: "ghost" as const,
      show: (row: any) => true,
    },
    {
      icon: Edit,
      label: "Edit",
      href: (row: any) => `/quotations/${row.id}/edit`,
      variant: "ghost" as const,
      show: (row: any) => row.status === "Draft",
    },
  ],
  
  // Pagination Config
  pagination: {
    pageSize: 10,
    pageSizeOptions: [10, 20, 50, 100],
  },
  
  // Default Sort
  defaultSort: {
    field: "created_at",
    direction: "desc" as const,
  },
}

// ==================== Component Implementation ====================

interface ListPageTemplateProps {
  config?: typeof CONFIG
}

export default function QuotationsPage({ config = CONFIG }: ListPageTemplateProps) {
  const router = useRouter()
  const supabase = createClient()
  
  // State Management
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

  // Load Filter Options (Related Table Data)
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

  // Load Data
  useEffect(() => {
    loadData()
  }, [searchTerm, selectedStatus, filters, sortField, sortDirection, currentPage])

  const loadData = async () => {
    setLoading(true)
    try {
      // Build Query, Include Related Project Info
      let query = supabase
        .from(config.table)
        .select(`
          *,
          projects(id, name)
        `, { count: "exact" })

      // Search
      if (searchTerm && config.search.enabled) {
        const searchConditions = config.search.fields
          .map(field => `${field}.ilike.%${searchTerm}%`)
          .join(",")
        query = query.or(searchConditions)
      }

      // Status Filter
      if (selectedStatus !== "all" && config.statusTabs.enabled) {
        query = query.eq(config.statusTabs.field, selectedStatus)
      }

      // Other Filters
      Object.entries(filters).forEach(([field, value]) => {
        if (value) {
          if (Array.isArray(value)) {
            // Date Range
            if (value[0]) query = query.gte(field, value[0])
            if (value[1]) query = query.lte(field, value[1])
          } else {
            query = query.eq(field, value)
          }
        }
      })

      // Sort
      query = query.order(sortField, { ascending: sortDirection === "asc" })

      // Pagination
      const from = (currentPage - 1) * config.pagination.pageSize
      const to = from + config.pagination.pageSize - 1
      query = query.range(from, to)

      const { data: results, error, count } = await query

      if (error) throw error

      // Transform Data, Add Project Name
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

  const totalPages = Math.ceil(totalCount / config.pagination.pageSize)
  const startItem = (currentPage - 1) * config.pagination.pageSize + 1
  const endItem = Math.min(currentPage * config.pagination.pageSize, totalCount)

  return (
    <MainLayout>
      <div className="p-8">
        {/* Page Title and Create Button */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <FileText className="h-8 w-8 text-primary" />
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
            {/* Search Box */}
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

            {/* Dynamic Filters */}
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

            {/* Placeholder if no filters */}
            {config.filters.length === 0 && !config.search.enabled && <div />}
          </div>

          {/* Status Tabs - Below Toolbar, Inside Card */}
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
                      Actions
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
                      Loading...
                    </TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={config.columns.length + (config.actions.length > 0 ? 1 : 0)}
                      className="px-6 py-4 text-center"
                    >
                      No data available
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
                                if (typeof (action as any).show === 'function') {
                                  return (action as any).show(row)
                                }
                                return true
                              })
                              .map((action, index) => {
                                if (index === 0 && config.actions.length === 1 && action.label === "View") {
                                  return (
                                    <Button
                                      key={index}
                                      variant="link"
                                      className="font-medium text-primary hover:underline p-0 h-auto"
                                      onClick={() => router.push(action.href(row))}
                                    >
                                      View Details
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
                Showing <span className="font-semibold text-foreground">{startItem}</span> to{" "}
                <span className="font-semibold text-foreground">{endItem}</span> of{" "}
                <span className="font-semibold text-foreground">{totalCount}</span> entries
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

