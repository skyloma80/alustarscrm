"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search, Plus, Package, Briefcase } from "lucide-react"

export default function ProductsPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedProject, setSelectedProject] = useState<string>("all")
  const [projects, setProjects] = useState<any[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  
  const pageSize = 20

  // 加载项目列表
  useEffect(() => {
    const loadProjects = async () => {
      const { data } = await supabase
        .from("projects")
        .select("id, name")
        .order("name")
      
      if (data) {
        setProjects(data)
      }
    }
    loadProjects()
  }, [])

  useEffect(() => {
    loadData()
  }, [searchTerm, selectedProject, currentPage])

  const loadData = async () => {
    setLoading(true)
    try {
      let results: any[] = []
      let count = 0

      if (selectedProject !== "all") {
        // 按项目筛选：先从products_projects获取产品ID列表
        const { data: productProjectsData } = await supabase
          .from("products_projects")
          .select("product_id")
          .eq("project_id", selectedProject)
        
        const productIds = productProjectsData?.map(pp => pp.product_id) || []
        
        if (productIds.length === 0) {
          // 该项目没有关联产品
          setData([])
          setTotalCount(0)
          setLoading(false)
          return
        }

        // 构建查询
        let query = supabase
          .from("products")
          .select("*", { count: "exact" })
          .in("id", productIds)

        // 搜索
        if (searchTerm) {
          query = query.or(`name.ilike.%${searchTerm}%,name_cn.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%,part_number.ilike.%${searchTerm}%`)
        }

        // 排序
        query = query.order("created_at", { ascending: false })

        // 分页
        const from = (currentPage - 1) * pageSize
        const to = from + pageSize - 1
        query = query.range(from, to)

        const { data: queryResults, error, count: queryCount } = await query
        if (error) throw error

        results = queryResults || []
        count = queryCount || 0
      } else {
        // 不筛选项目，显示所有产品
        let query = supabase
          .from("products")
          .select("*", { count: "exact" })

        // 搜索
        if (searchTerm) {
          query = query.or(`name.ilike.%${searchTerm}%,name_cn.ilike.%${searchTerm}%,sku.ilike.%${searchTerm}%,part_number.ilike.%${searchTerm}%`)
        }

        // 排序
        query = query.order("created_at", { ascending: false })

        // 分页
        const from = (currentPage - 1) * pageSize
        const to = from + pageSize - 1
        query = query.range(from, to)

        const { data: queryResults, error, count: queryCount } = await query
        if (error) throw error

        results = queryResults || []
        count = queryCount || 0
      }

      setData(results)
      setTotalCount(count)
    } catch (error: any) {
      console.error("Error loading data:", error)
      setData([])
      setTotalCount(0)
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.ceil(totalCount / pageSize)
  const startItem = (currentPage - 1) * pageSize + 1
  const endItem = Math.min(currentPage * pageSize, totalCount)

  return (
    <MainLayout>
      <div className="p-8">
        {/* 页面标题和创建按钮 */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">产品管理</h1>
              <p className="text-muted-foreground mt-1">管理所有产品信息</p>
            </div>
            <Button onClick={() => router.push("/products/new")} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              新建
            </Button>
          </div>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle>产品列表</CardTitle>
          </CardHeader>
          <CardContent>
            {/* Search & Filters */}
            <div className="pb-6 mb-6 border-b">
              <div className="flex flex-wrap items-center gap-4">
                {/* 搜索框 */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="搜索产品名称、SKU、型号..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value)
                      setCurrentPage(1)
                    }}
                    className="pl-10"
                  />
                </div>
                
                {/* 项目筛选 */}
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4 z-10" />
                  <Select
                    value={selectedProject}
                    onValueChange={(value) => {
                      setSelectedProject(value)
                      setCurrentPage(1)
                    }}
                  >
                    <SelectTrigger className="w-[200px] pl-10">
                      <SelectValue placeholder="筛选项目" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">全部项目</SelectItem>
                      {projects.map((project) => (
                        <SelectItem key={project.id} value={project.id}>
                          {project.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="font-semibold">产品名称</TableHead>
                  <TableHead className="font-semibold">SKU</TableHead>
                  <TableHead className="font-semibold">型号</TableHead>
                  <TableHead className="font-semibold">单位</TableHead>
                  <TableHead className="font-semibold">类别</TableHead>
                  <TableHead className="font-semibold">状态</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <div className="flex flex-col items-center gap-2">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                        <p className="text-muted-foreground">加载中...</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : data.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12">
                      <p className="text-muted-foreground">暂无数据</p>
                    </TableCell>
                  </TableRow>
                ) : (
                  data.map((row) => (
                    <TableRow 
                      key={row.id} 
                      className="hover:bg-muted/50 cursor-pointer"
                      onClick={() => router.push(`/products/${row.id}`)}
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium">{row.name}</p>
                          {row.name_cn && (
                            <p className="text-sm text-muted-foreground">{row.name_cn}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{row.sku || "-"}</TableCell>
                      <TableCell>{row.part_number || "-"}</TableCell>
                      <TableCell>{row.unit || "-"}</TableCell>
                      <TableCell>{row.category || "-"}</TableCell>
                      <TableCell>
                        <Badge variant={row.is_active ? "default" : "secondary"}>
                          {row.is_active ? "启用" : "停用"}
                        </Badge>
                      </TableCell>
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
