'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ChevronRight, ChevronDown, Folder, FolderOpen, Building2, Briefcase } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'

export interface TreeNode {
  id: string
  name: string
  type: 'customer' | 'project' | 'folder'
  path: string
  children?: TreeNode[]
  customerId?: string
  projectId?: string
  expanded?: boolean
}

interface FileTreeNavProps {
  onSelectPath: (path: string, node: TreeNode) => void
  selectedPath?: string
}

export function FileTreeNav({ onSelectPath, selectedPath }: FileTreeNavProps) {
  const [tree, setTree] = useState<TreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())

  useEffect(() => {
    loadTree()
  }, [])

  const loadTree = async () => {
    setLoading(true)
    const supabase = createClient()

    try {
      // 加载所有客户（包含简称）
      const { data: customers, error: customersError } = await supabase
        .from('customers')
        .select('id, name, short_name')
        .order('name')

      if (customersError) throw customersError

      // 加载所有项目
      const { data: projects, error: projectsError } = await supabase
        .from('projects')
        .select('id, name, customer_id')
        .order('name')

      if (projectsError) throw projectsError

      // 加载所有产品-项目关联关系
      const { data: productProjectRelations } = await supabase
        .from('products_projects')
        .select('product_id, project_id, products(id, name)')
        .order('products(name)')

      // 加载所有报价单
      const { data: quotations } = await supabase
        .from('quotations')
        .select('id, quotation_number, project_id')
        .order('quotation_number')

      // 加载所有 RFQs
      const { data: rfqs } = await supabase
        .from('rfqs')
        .select('id, rfq_number, project_id')
        .order('rfq_number')

      // 加载所有订单
      const { data: orders } = await supabase
        .from('purchase_orders')
        .select('id, po_number, project_id')
        .order('po_number')

      // 构建树形结构
      const treeData: TreeNode[] = (customers || []).map((customer) => {
        // 优先使用简称，如果没有则使用完整名称
        const customerDisplayName = customer.short_name || customer.name
        
        const customerProjects = (projects || [])
          .filter((p) => p.customer_id === customer.id)
          .map((project) => {
            // 获取该项目的所有产品
            const projectProducts = (productProjectRelations || [])
              .filter((rel: any) => rel.project_id === project.id && rel.products)
              .map((rel: any) => {
                const product = rel.products
                return {
                  id: `product-${product.id}`,
                  name: product.name,
                  type: 'folder' as const,
                  path: `${customerDisplayName}/${project.name}/products/${product.name}`,
                  customerId: customer.id,
                  projectId: project.id,
                  children: [],
                }
              })

            return {
              id: `project-${project.id}`,
              name: project.name,
              type: 'project' as const,
              path: `${customerDisplayName}/${project.name}`,
              customerId: customer.id,
              projectId: project.id,
              children: [
                {
                  id: `folder-${project.id}-products`,
                  name: 'products',
                  type: 'folder' as const,
                  path: `${customerDisplayName}/${project.name}/products`,
                  customerId: customer.id,
                  projectId: project.id,
                  children: projectProducts, // 添加产品子节点
                },
              {
                id: `folder-${project.id}-rfqs`,
                name: 'rfqs',
                type: 'folder' as const,
                path: `${customerDisplayName}/${project.name}/rfqs`,
                customerId: customer.id,
                projectId: project.id,
                children: (rfqs || [])
                  .filter((r: any) => r.project_id === project.id)
                  .map((rfq: any) => ({
                    id: `rfq-${rfq.id}`,
                    name: rfq.rfq_number,
                    type: 'folder' as const,
                    path: `${customerDisplayName}/${project.name}/rfqs/${rfq.rfq_number}`,
                    customerId: customer.id,
                    projectId: project.id,
                    children: [],
                  })),
              },
              {
                id: `folder-${project.id}-orders`,
                name: 'orders',
                type: 'folder' as const,
                path: `${customerDisplayName}/${project.name}/orders`,
                customerId: customer.id,
                projectId: project.id,
                children: (orders || [])
                  .filter((o: any) => o.project_id === project.id)
                  .map((order: any) => ({
                    id: `order-${order.id}`,
                    name: order.po_number,
                    type: 'folder' as const,
                    path: `${customerDisplayName}/${project.name}/orders/${order.po_number}`,
                    customerId: customer.id,
                    projectId: project.id,
                    children: [],
                  })),
              },
              {
                id: `folder-${project.id}-quotations`,
                name: 'quotations',
                type: 'folder' as const,
                path: `${customerDisplayName}/${project.name}/quotations`,
                customerId: customer.id,
                projectId: project.id,
                children: (quotations || [])
                  .filter((q: any) => q.project_id === project.id)
                  .map((quotation: any) => ({
                    id: `quotation-${quotation.id}`,
                    name: quotation.quotation_number,
                    type: 'folder' as const,
                    path: `${customerDisplayName}/${project.name}/quotations/${quotation.quotation_number}`,
                    customerId: customer.id,
                    projectId: project.id,
                    children: [],
                  })),
              },
            ],
            }
          })

        return {
          id: `customer-${customer.id}`,
          name: customer.short_name || customer.name, // 优先显示简称
          type: 'customer' as const,
          path: customerDisplayName, // 路径也使用简称
          customerId: customer.id,
          children: customerProjects,
        }
      })

      setTree(treeData)
    } catch (error) {
      console.error('Failed to load tree:', error)
    } finally {
      setLoading(false)
    }
  }

  const toggleExpand = (nodeId: string) => {
    setExpandedNodes((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId)
      } else {
        newSet.add(nodeId)
      }
      return newSet
    })
  }

  const handleNodeClick = (node: TreeNode) => {
    // 如果有子节点，切换展开状态
    if (node.children && node.children.length > 0) {
      toggleExpand(node.id)
    }
    // 选中当前节点
    onSelectPath(node.path, node)
  }

  const renderNode = (node: TreeNode, level: number = 0) => {
    const isExpanded = expandedNodes.has(node.id)
    const hasChildren = node.children && node.children.length > 0
    const isSelected = selectedPath === node.path

    return (
      <div key={node.id}>
        <Button
          variant="ghost"
          className={cn(
            'w-full justify-start text-sm font-normal h-9 px-2 hover:bg-accent/50',
            isSelected && 'bg-accent text-accent-foreground font-medium'
          )}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
          onClick={() => handleNodeClick(node)}
          title={node.name}
        >
          {/* 展开/折叠图标 */}
          {hasChildren && (
            <span className="mr-1 flex-shrink-0">
              {isExpanded ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronRight className="h-4 w-4" />
              )}
            </span>
          )}
          {!hasChildren && <span className="w-5 flex-shrink-0" />}

          {/* 节点图标 */}
          {node.type === 'customer' && (
            <Building2 className="h-4 w-4 mr-2 flex-shrink-0 text-blue-500" />
          )}
          {node.type === 'project' && (
            <Briefcase className="h-4 w-4 mr-2 flex-shrink-0 text-green-500" />
          )}
          {node.type === 'folder' && (
            <>
              {isExpanded ? (
                <FolderOpen className="h-4 w-4 mr-2 flex-shrink-0 text-amber-500" />
              ) : (
                <Folder className="h-4 w-4 mr-2 flex-shrink-0 text-amber-500" />
              )}
            </>
          )}

          {/* 节点名称 */}
          <span className="truncate flex-1 text-left">{node.name}</span>
        </Button>

        {/* 子节点 */}
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map((child) => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    )
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-sm text-muted-foreground">加载中...</div>
      </div>
    )
  }

  return (
    <ScrollArea className="h-full">
      <div className="p-1.5 space-y-0.5">
        {tree.length === 0 ? (
          <div className="text-sm text-muted-foreground text-center py-8">
            暂无客户数据
          </div>
        ) : (
          tree.map((node) => renderNode(node))
        )}
      </div>
    </ScrollArea>
  )
}
