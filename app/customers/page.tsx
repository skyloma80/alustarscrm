/**
 * customers 列表页
 * 
 * 自动生成，请根据需要调整
 */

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
import { Search, Plus, Eye, Edit, ArrowUpDown, Building2, Mail, Phone, MapPin, Star, Tag, Upload, FileSpreadsheet } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { StarRating } from "@/components/ui/star-rating"
import { MainLayout } from "@/components/layout/main-layout"
import { ExcelImportDialog } from "@/components/customers/excel-import-dialog"

const CONFIG = {
  title: "Customers",
  createButtonText: "Add New Customer",
  createRoute: "/customers/new",
  
  table: "customers",
  idField: "id",
  
  search: {
    enabled: true,
    placeholder: "Search by name, short name, email, phone",
    fields: ["name","short_name","email","phone"],
  },
  
  statusTabs: {
    enabled: false,
    field: "",
    options: [],
  },
  
  columns: [
    {
      key: "customer_number",
      label: "Customer #",
      sortable: true,
    },
    {
      key: "name",
      label: "Company",
      sortable: true,
    },
    {
      key: "type",
      label: "Type",
      sortable: true,
    },
    {
      key: "country",
      label: "Location",
      sortable: true,
    },
    {
      key: "email",
      label: "Contact",
      sortable: false,
    },
    {
      key: "rating",
      label: "Rating",
      sortable: true,
    },
  ],
  
  pagination: {
    pageSize: 20,
  },
  
  defaultSort: {
    field: "created_at",
    direction: "desc" as const,
  },
}

export default function CustomersPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedStatus, setSelectedStatus] = useState("all")
  const [sortField, setSortField] = useState(CONFIG.defaultSort.field)
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">(CONFIG.defaultSort.direction as "asc" | "desc")
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [importDialogOpen, setImportDialogOpen] = useState(false)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    loadData()
  }, [searchTerm, selectedStatus, sortField, sortDirection, currentPage])

  const loadData = async () => {
    setLoading(true)
    try {
      let query = supabase
        .from(CONFIG.table)
        .select("*", { count: "exact" })

      if (searchTerm && CONFIG.search.enabled) {
        const conditions = CONFIG.search.fields
          .map((f) => `${f}.ilike.%${searchTerm}%`)
          .join(",")
        query = query.or(conditions)
      }

      if (selectedStatus !== "all" && CONFIG.statusTabs.enabled) {
        query = query.eq(CONFIG.statusTabs.field, selectedStatus)
      }

      query = query.order(sortField, { ascending: sortDirection === "asc" })

      const from = (currentPage - 1) * CONFIG.pagination.pageSize
      const to = from + CONFIG.pagination.pageSize - 1
      query = query.range(from, to)

      const { data: results, error, count } = await query

      if (error) throw error

      setData(results || [])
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

  const handleExport = async () => {
    setExporting(true)
    try {
      const response = await fetch('/api/customers/export')
      if (response.ok) {
        const blob = await response.blob()
        const downloadUrl = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = downloadUrl
        a.download = `customers_${new Date().toISOString().split('T')[0]}.xlsx`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(downloadUrl)
        document.body.removeChild(a)
      } else {
        alert('导出失败')
      }
    } catch (error) {
      console.error('Export error:', error)
      alert('导出过程中出现错误')
    } finally {
      setExporting(false)
    }
  }

  const handleImportComplete = () => {
    loadData()
  }

  const totalPages = Math.ceil(totalCount / CONFIG.pagination.pageSize)

  return (
    <MainLayout>
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{CONFIG.title}</h1>
            <p className="text-muted-foreground mt-1">
              Manage your customer relationships and accounts
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="lg"
              onClick={() => setImportDialogOpen(true)}
            >
              <Upload className="mr-2 h-4 w-4" />
              从Excel导入
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={handleExport}
              disabled={exporting || data.length === 0}
            >
              {exporting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                  导出中...
                </>
              ) : (
                <>
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  导出到Excel
                </>
              )}
            </Button>
            <Button onClick={() => router.push(CONFIG.createRoute)} size="lg">
              <Plus className="mr-2 h-4 w-4" />
              {CONFIG.createButtonText}
            </Button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total Customers</CardDescription>
            <CardTitle className="text-3xl">{totalCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Active</CardDescription>
            <CardTitle className="text-3xl">{data.filter(d => d.type !== 'Inactive').length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>This Month</CardDescription>
            <CardTitle className="text-3xl">-</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Avg Rating</CardDescription>
            <CardTitle className="text-3xl">-</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Search & Filter */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder={CONFIG.search.placeholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline">
              <ArrowUpDown className="mr-2 h-4 w-4" />
              Sort
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card className="border">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                {CONFIG.columns.map((column: any) => (
                  <TableHead
                    key={column.key}
                    className={column.sortable ? "cursor-pointer hover:bg-muted" : ""}
                    onClick={() => column.sortable && handleSort(column.key)}
                  >
                    <div className="flex items-center gap-2 font-semibold">
                      {column.label}
                      {column.sortable && sortField === column.key && (
                        <span className="text-primary">{sortDirection === "asc" ? "↑" : "↓"}</span>
                      )}
                    </div>
                  </TableHead>
                ))}
                <TableHead className="text-right sticky right-0 bg-muted/50">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={CONFIG.columns.length + 1} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                      <p className="text-muted-foreground">Loading customers...</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={CONFIG.columns.length + 1} className="text-center py-12">
                    <div className="flex flex-col items-center gap-2">
                      <Building2 className="h-12 w-12 text-muted-foreground/50" />
                      <p className="text-lg font-medium">No customers found</p>
                      <p className="text-sm text-muted-foreground">Get started by creating your first customer</p>
                      <Button onClick={() => router.push(CONFIG.createRoute)} className="mt-4">
                        <Plus className="mr-2 h-4 w-4" />
                        Add New Customer
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row) => (
                  <TableRow key={row[CONFIG.idField]} className="hover:bg-muted/50">
                    {/* Customer Number */}
                    <TableCell className="font-medium">
                      <div className="text-sm">{row.customer_number || "-"}</div>
                    </TableCell>
                    
                    {/* Company */}
                    <TableCell>
                      <div className="flex items-start gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground mt-0.5" />
                        <div>
                          <div className="font-medium">{row.short_name || row.name}</div>
                          {row.short_name && (
                            <div className="text-xs text-muted-foreground">{row.name}</div>
                          )}
                          {row.name_cn && (
                            <div className="text-sm text-muted-foreground">{row.name_cn}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    
                    {/* Type */}
                    <TableCell>
                      <Badge variant={row.type === 'Key Account' ? 'default' : 'secondary'}>
                        {row.type || 'Prospect'}
                      </Badge>
                    </TableCell>
                    
                    {/* Location */}
                    <TableCell>
                      <div className="flex items-center gap-1.5 text-sm">
                        <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                        <span>{row.country || '-'}</span>
                        {row.city && <span className="text-muted-foreground">• {row.city}</span>}
                      </div>
                    </TableCell>
                    
                    {/* Contact */}
                    <TableCell>
                      <div className="space-y-1">
                        {row.email && (
                          <div className="flex items-center gap-1.5 text-sm">
                            <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="truncate max-w-[200px]">{row.email}</span>
                          </div>
                        )}
                        {row.phone && (
                          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Phone className="h-3.5 w-3.5" />
                            <span>{row.phone}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    
                    {/* Rating */}
                    <TableCell>
                      {row.rating !== null && row.rating !== undefined ? (
                        <StarRating rating={row.rating} className="scale-90" />
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    
                    {/* Actions */}
                    <TableCell className="text-right sticky right-0 bg-inherit shadow-[-4px_0_6px_-1px_rgba(0,0,0,0.1)]">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => router.push(`/customers/${row.id}`)}
                          title="View Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => router.push(`/customers/${row.id}/edit`)}
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          <div className="flex items-center justify-between px-6 py-4 border-t">
            <div className="text-sm text-muted-foreground">
              Showing <span className="font-medium text-foreground">{(currentPage - 1) * CONFIG.pagination.pageSize + 1}</span> to{" "}
              <span className="font-medium text-foreground">{Math.min(currentPage * CONFIG.pagination.pageSize, totalCount)}</span> of{" "}
              <span className="font-medium text-foreground">{totalCount}</span> results
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const page = i + 1
                  return (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                      className="w-8"
                    >
                      {page}
                    </Button>
                  )
                })}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
      {/* Import Dialog */}
      <ExcelImportDialog
        open={importDialogOpen}
        onOpenChange={setImportDialogOpen}
        onImportComplete={handleImportComplete}
      />
    </div>
    </MainLayout>
  )
}


