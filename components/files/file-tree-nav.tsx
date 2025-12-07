'use client'

import { useState, useEffect, useCallback } from 'react'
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

  // 展开到指定路径
  const expandToPath = useCallback((targetPath: string) => {
    const nodesToExpand: string[] = []
    
    // 标准化路径用于比较（将下划线转换为空格）
    const normalizePath = (path: string): string => {
      return path.replace(/_/g, ' ')
    }
    
    const normalizedTargetPath = normalizePath(targetPath)
    
    // 递归查找路径对应的节点
    const findNodeByPath = (nodes: TreeNode[], path: string): TreeNode | null => {
      for (const node of nodes) {
        const normalizedNodePath = normalizePath(node.path)
        
        if (normalizedNodePath === path) {
          return node
        }
        if (node.children) {
          const found = findNodeByPath(node.children, path)
          if (found) {
            // 找到了，把当前节点加入展开列表
            nodesToExpand.push(node.id)
            return found
          }
        }
      }
      return null
    }
    
    const targetNode = findNodeByPath(tree, normalizedTargetPath)
    if (targetNode) {
      console.log('🌲 展开路径:', targetPath, '标准化:', normalizedTargetPath, '需要展开的节点:', nodesToExpand)
      setExpandedNodes(new Set(nodesToExpand))
    } else {
      console.warn('⚠️ 未找到路径:', targetPath, '标准化:', normalizedTargetPath)
    }
  }, [tree])

  useEffect(() => {
    loadTree()
  }, [])

  // 当 selectedPath 变化时，自动展开到该路径
  useEffect(() => {
    if (selectedPath && tree.length > 0) {
      console.log('🔍 准备展开路径:', selectedPath, '树节点数:', tree.length)
      expandToPath(selectedPath)
    }
  }, [selectedPath, tree, expandToPath])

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

      // 加载所有销售订单
      const { data: salesOrders } = await supabase
        .from('orders')
        .select('id, order_number, project_id')
        .order('order_number')
      
      // 加载所有采购订单
      const { data: purchaseOrders } = await supabase
        .from('purchase_orders')
        .select('id, po_number, project_id')
        .order('po_number')

      // 路径清理函数（与文件上传时保持一致）
      const cleanPathComponent = (str: string): string => {
        if (!str) return 'unknown'
        return str
          .replace(/[/\\?*:|"<>]/g, '-')
          .replace(/\s+/g, '_')
          .replace(/[\u4e00-\u9fa5]/g, '')
          .replace(/[^\w.-]/g, '_')
          .replace(/_+/g, '_')
          .replace(/^[._-]+|[._-]+$/g, '')
          .trim() || 'unknown'
      }

      // 构建树形结构
      const treeData: TreeNode[] = (customers || []).map((customer) => {
        // 优先使用简称，如果没有则使用完整名称
        const customerDisplayName = customer.short_name || customer.name
        // 清理后的路径（用于匹配存储路径）
        const customerPathName = cleanPathComponent(customerDisplayName)
        
        const customerProjects = (projects || [])
          .filter((p) => p.customer_id === customer.id)
          .map((project) => {
            const projectPathName = cleanPathComponent(project.name)
            
            // 获取该项目的所有产品
            const projectProducts = (productProjectRelations || [])
              .filter((rel: any) => rel.project_id === project.id && rel.products)
              .map((rel: any) => {
                const product = rel.products
                const productPathName = cleanPathComponent(product.name)
                return {
                  id: `product-${product.id}`,
                  name: product.name,
                  type: 'folder' as const,
                  path: `${customerPathName}/${projectPathName}/products/${productPathName}`,
                  customerId: customer.id,
                  projectId: project.id,
                  children: [],
                }
              })

            return {
              id: `project-${project.id}`,
              name: project.name,
              type: 'project' as const,
              path: `${customerPathName}/${projectPathName}`,
              customerId: customer.id,
              projectId: project.id,
              children: [
                {
                  id: `folder-${project.id}-products`,
                  name: 'products',
                  type: 'folder' as const,
                  path: `${customerPathName}/${projectPathName}/products`,
                  customerId: customer.id,
                  projectId: project.id,
                  children: projectProducts, // 添加产品子节点
                },
              {
                id: `folder-${project.id}-rfqs`,
                name: 'rfqs',
                type: 'folder' as const,
                path: `${customerPathName}/${projectPathName}/rfqs`,
                customerId: customer.id,
                projectId: project.id,
                children: (rfqs || [])
                  .filter((r: any) => r.project_id === project.id)
                  .map((rfq: any) => ({
                    id: `rfq-${rfq.id}`,
                    name: rfq.rfq_number,
                    type: 'folder' as const,
                    path: `${customerPathName}/${projectPathName}/rfqs/${rfq.rfq_number}`,
                    customerId: customer.id,
                    projectId: project.id,
                    children: [],
                  })),
              },
              {
                id: `folder-${project.id}-orders`,
                name: 'orders',
                type: 'folder' as const,
                path: `${customerPathName}/${projectPathName}/orders`,
                customerId: customer.id,
                projectId: project.id,
                children: (salesOrders || [])
                  .filter((o: any) => o.project_id === project.id)
                  .map((order: any) => ({
                    id: `order-${order.id}`,
                    name: order.order_number,
                    type: 'folder' as const,
                    path: `${customerPathName}/${projectPathName}/orders/${order.order_number}`,
                    customerId: customer.id,
                    projectId: project.id,
                    children: [
                      {
                        id: `folder-order-${order.id}-pi`,
                        name: 'pi',
                        type: 'folder' as const,
                        path: `${customerPathName}/${projectPathName}/orders/${order.order_number}/pi`,
                        customerId: customer.id,
                        projectId: project.id,
                        children: [],
                      },
                      {
                        id: `folder-order-${order.id}-payment_receipts`,
                        name: 'payment_receipts',
                        type: 'folder' as const,
                        path: `${customerPathName}/${projectPathName}/orders/${order.order_number}/payment_receipts`,
                        customerId: customer.id,
                        projectId: project.id,
                        children: [],
                      }
                    ],
                  })),
              },
              {
                id: `folder-${project.id}-quotations`,
                name: 'quotations',
                type: 'folder' as const,
                path: `${customerPathName}/${projectPathName}/quotations`,
                customerId: customer.id,
                projectId: project.id,
                children: (quotations || [])
                  .filter((q: any) => q.project_id === project.id)
                  .map((quotation: any) => ({
                    id: `quotation-${quotation.id}`,
                    name: quotation.quotation_number,
                    type: 'folder' as const,
                    path: `${customerPathName}/${projectPathName}/quotations/${quotation.quotation_number}`,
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
          path: customerPathName, // 使用清理后的路径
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
    // 选中当前节点
    onSelectPath(node.path, node)
    
    // 如果有子节点且未展开，则展开它
    if (node.children && node.children.length > 0) {
      if (!expandedNodes.has(node.id)) {
        setExpandedNodes(prev => new Set(prev).add(node.id))
      }
    }
  }
  
  const handleToggleExpand = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation() // 阻止事件冒泡到父节点
    toggleExpand(nodeId)
  }

  const renderNode = (node: TreeNode, level: number = 0) => {
    const isExpanded = expandedNodes.has(node.id)
    const hasChildren = node.children && node.children.length > 0
    // 标准化路径比较（处理下划线 vs 空格）
    const normalizedSelectedPath = selectedPath?.replace(/_/g, ' ') || ''
    const normalizedNodePath = node.path.replace(/_/g, ' ')
    const isSelected = normalizedSelectedPath === normalizedNodePath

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
            <span 
              className="mr-1 flex-shrink-0 cursor-pointer hover:bg-accent/50 rounded p-0.5"
              onClick={(e) => handleToggleExpand(e, node.id)}
            >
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
