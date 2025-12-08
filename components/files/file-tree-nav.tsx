'use client'

import { useState, useEffect, useCallback, useRef, memo } from 'react'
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
  hasChildren?: boolean  // 标记是否有子节点（未加载）
  childrenLoaded?: boolean  // 标记子节点是否已加载
}

interface FileTreeNavProps {
  onSelectPath: (path: string, node: TreeNode) => void
  selectedPath?: string
}

export function FileTreeNav({ onSelectPath, selectedPath }: FileTreeNavProps) {
  const [tree, setTree] = useState<TreeNode[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set())
  
  // 防止重复加载
  const hasLoadedRef = useRef(false)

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
      if (process.env.NODE_ENV === 'development') {
        console.log('🌲 展开路径:', targetPath)
      }
      setExpandedNodes(new Set(nodesToExpand))
    } else if (process.env.NODE_ENV === 'development') {
      console.warn('⚠️ 未找到路径:', targetPath)
    }
  }, [tree])

  useEffect(() => {
    // 防止重复调用（React StrictMode）
    if (hasLoadedRef.current) return
    hasLoadedRef.current = true
    
    loadTree()
  }, [])

  // 当 selectedPath 变化时，自动展开到该路径
  useEffect(() => {
    if (selectedPath && tree.length > 0) {
      if (process.env.NODE_ENV === 'development') {
        console.log('🔍 准备展开路径:', selectedPath)
      }
      expandToPath(selectedPath)
    }
  }, [selectedPath, tree, expandToPath])

  const loadTree = async () => {
    setLoading(true)
    const supabase = createClient()

    try {
      const startTime = Date.now()
      
      // 🚀 懒加载优化：只加载客户和项目，不加载子文件夹
      const [customersResult, projectsResult] = await Promise.all([
        supabase
          .from('customers')
          .select('id, name, short_name')
          .order('name'),
        
        supabase
          .from('projects')
          .select('id, name, customer_id')
          .order('name'),
      ])

      const customers = customersResult.data
      const projects = projectsResult.data

      if (customersResult.error) throw customersResult.error
      if (projectsResult.error) throw projectsResult.error
      
      if (process.env.NODE_ENV === 'development') {
        const loadTime = Date.now() - startTime
        console.log(`📂 文件树初始加载: ${loadTime}ms (懒加载模式)`)
      }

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

      // 🚀 懒加载：只构建客户和项目层级，子文件夹按需加载
      const treeData: TreeNode[] = (customers || []).map((customer) => {
        const customerDisplayName = customer.short_name || customer.name
        const customerPathName = cleanPathComponent(customerDisplayName)
        
        const customerProjects = (projects || [])
          .filter((p) => p.customer_id === customer.id)
          .map((project) => {
            const projectPathName = cleanPathComponent(project.name)
            
            return {
              id: `project-${project.id}`,
              name: project.name,
              type: 'project' as const,
              path: `${customerPathName}/${projectPathName}`,
              customerId: customer.id,
              projectId: project.id,
              hasChildren: true,  // 标记有子节点但未加载
              childrenLoaded: false,  // 子节点未加载
              children: [],  // 初始为空
            }
          })

        return {
          id: `customer-${customer.id}`,
          name: customer.short_name || customer.name,
          type: 'customer' as const,
          path: customerPathName,
          customerId: customer.id,
          children: customerProjects,
        }
      })

      setTree(treeData)
      
      // 默认展开所有客户节点，提升初始渲染体验
      const customerNodeIds = treeData.map(customer => customer.id)
      setExpandedNodes(new Set(customerNodeIds))
      
    } catch (error) {
      console.error('Failed to load tree:', error)
    } finally {
      setLoading(false)
    }
  }

  // 懒加载项目的子文件夹
  const loadProjectChildren = useCallback(async (projectNode: TreeNode) => {
    if (projectNode.childrenLoaded) return  // 已加载，跳过
    
    const supabase = createClient()
    const startTime = Date.now()
    
    try {
      const projectId = projectNode.projectId
      const customerPathName = projectNode.path.split('/')[0]
      const projectPathName = projectNode.path.split('/')[1]
      
      // 并行加载项目的所有子数据
      const [productsResult, rfqsResult, ordersResult, quotationsResult] = await Promise.all([
        supabase
          .from('products_projects')
          .select('product_id, project_id, products(id, name)')
          .eq('project_id', projectId)
          .not('products', 'is', null),
        
        supabase
          .from('rfqs')
          .select('id, rfq_number')
          .eq('project_id', projectId)
          .order('rfq_number'),
        
        supabase
          .from('orders')
          .select('id, order_number')
          .eq('project_id', projectId)
          .order('order_number'),
        
        supabase
          .from('quotations')
          .select('id, quotation_number')
          .eq('project_id', projectId)
          .order('quotation_number'),
      ])
      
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
      
      // 构建子节点
      const children: TreeNode[] = []
      
      // Products folder
      if (productsResult.data && productsResult.data.length > 0) {
        const productChildren = productsResult.data.map((rel: any) => {
          const product = rel.products
          const productPathName = cleanPathComponent(product.name)
          return {
            id: `product-${product.id}`,
            name: product.name,
            type: 'folder' as const,
            path: `${customerPathName}/${projectPathName}/products/${productPathName}`,
            customerId: projectNode.customerId,
            projectId: projectNode.projectId,
            children: [],
          }
        })
        
        children.push({
          id: `folder-${projectId}-products`,
          name: 'products',
          type: 'folder' as const,
          path: `${customerPathName}/${projectPathName}/products`,
          customerId: projectNode.customerId,
          projectId: projectNode.projectId,
          children: productChildren,
        })
      }
      
      // RFQs folder
      if (rfqsResult.data && rfqsResult.data.length > 0) {
        const rfqChildren = rfqsResult.data.map((rfq: any) => ({
          id: `rfq-${rfq.id}`,
          name: rfq.rfq_number,
          type: 'folder' as const,
          path: `${customerPathName}/${projectPathName}/rfqs/${rfq.rfq_number}`,
          customerId: projectNode.customerId,
          projectId: projectNode.projectId,
          children: [],
        }))
        
        children.push({
          id: `folder-${projectId}-rfqs`,
          name: 'rfqs',
          type: 'folder' as const,
          path: `${customerPathName}/${projectPathName}/rfqs`,
          customerId: projectNode.customerId,
          projectId: projectNode.projectId,
          children: rfqChildren,
        })
      }
      
      // Orders folder
      if (ordersResult.data && ordersResult.data.length > 0) {
        const orderChildren = ordersResult.data.map((order: any) => ({
          id: `order-${order.id}`,
          name: order.order_number,
          type: 'folder' as const,
          path: `${customerPathName}/${projectPathName}/orders/${order.order_number}`,
          customerId: projectNode.customerId,
          projectId: projectNode.projectId,
          children: [
            {
              id: `folder-order-${order.id}-pi`,
              name: 'pi',
              type: 'folder' as const,
              path: `${customerPathName}/${projectPathName}/orders/${order.order_number}/pi`,
              customerId: projectNode.customerId,
              projectId: projectNode.projectId,
              children: [],
            },
            {
              id: `folder-order-${order.id}-payment_receipts`,
              name: 'payment_receipts',
              type: 'folder' as const,
              path: `${customerPathName}/${projectPathName}/orders/${order.order_number}/payment_receipts`,
              customerId: projectNode.customerId,
              projectId: projectNode.projectId,
              children: [],
            }
          ],
        }))
        
        children.push({
          id: `folder-${projectId}-orders`,
          name: 'orders',
          type: 'folder' as const,
          path: `${customerPathName}/${projectPathName}/orders`,
          customerId: projectNode.customerId,
          projectId: projectNode.projectId,
          children: orderChildren,
        })
      }
      
      // Quotations folder
      if (quotationsResult.data && quotationsResult.data.length > 0) {
        const quotationChildren = quotationsResult.data.map((quotation: any) => ({
          id: `quotation-${quotation.id}`,
          name: quotation.quotation_number,
          type: 'folder' as const,
          path: `${customerPathName}/${projectPathName}/quotations/${quotation.quotation_number}`,
          customerId: projectNode.customerId,
          projectId: projectNode.projectId,
          children: [],
        }))
        
        children.push({
          id: `folder-${projectId}-quotations`,
          name: 'quotations',
          type: 'folder' as const,
          path: `${customerPathName}/${projectPathName}/quotations`,
          customerId: projectNode.customerId,
          projectId: projectNode.projectId,
          children: quotationChildren,
        })
      }
      
      // 更新树状态
      setTree(prevTree => {
        const updateNode = (nodes: TreeNode[]): TreeNode[] => {
          return nodes.map(node => {
            if (node.id === projectNode.id) {
              return {
                ...node,
                children,
                childrenLoaded: true,
              }
            }
            if (node.children) {
              return {
                ...node,
                children: updateNode(node.children),
              }
            }
            return node
          })
        }
        return updateNode(prevTree)
      })
      
      if (process.env.NODE_ENV === 'development') {
        const loadTime = Date.now() - startTime
        console.log(`📂 懒加载项目子文件夹: ${projectNode.name} (${loadTime}ms)`)
      }
    } catch (error) {
      console.error('Failed to load project children:', error)
    }
  }, [])

  const toggleExpand = useCallback(async (nodeId: string, node?: TreeNode) => {
    // 如果是项目节点且未加载子节点，先加载
    if (node && node.type === 'project' && !node.childrenLoaded) {
      await loadProjectChildren(node)
    }
    
    setExpandedNodes((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(nodeId)) {
        newSet.delete(nodeId)
      } else {
        newSet.add(nodeId)
      }
      return newSet
    })
  }, [loadProjectChildren])

  const handleNodeClick = useCallback((node: TreeNode) => {
    // 选中当前节点
    onSelectPath(node.path, node)
    
    // 如果有子节点（已加载或标记为有子节点）且未展开，则展开它
    const hasChildren = (node.children && node.children.length > 0) || node.hasChildren
    if (hasChildren) {
      setExpandedNodes(prev => {
        if (!prev.has(node.id)) {
          return new Set(prev).add(node.id)
        }
        return prev
      })
    }
  }, [onSelectPath])
  
  const handleToggleExpand = useCallback((e: React.MouseEvent, nodeId: string, node: TreeNode) => {
    e.stopPropagation() // 阻止事件冒泡到父节点
    toggleExpand(nodeId, node)
  }, [toggleExpand])

  // 优化的节点组件（使用 memo 避免不必要的重渲染）
  const TreeNodeItem = memo(({ 
    node, 
    level, 
    isExpanded, 
    isSelected, 
    onNodeClick, 
    onToggleExpand 
  }: {
    node: TreeNode
    level: number
    isExpanded: boolean
    isSelected: boolean
    onNodeClick: (node: TreeNode) => void
    onToggleExpand: (e: React.MouseEvent, nodeId: string, node: TreeNode) => void
  }) => {
    const hasChildren = (node.children && node.children.length > 0) || node.hasChildren

    return (
      <div>
        <Button
          variant="ghost"
          className={cn(
            'w-full justify-start text-sm font-normal h-9 px-2 hover:bg-accent/50',
            isSelected && 'bg-accent text-accent-foreground font-medium'
          )}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
          onClick={() => onNodeClick(node)}
          title={node.name}
        >
          {/* 展开/折叠图标 */}
          {hasChildren && (
            <span 
              className="mr-1 flex-shrink-0 cursor-pointer hover:bg-accent/50 rounded p-0.5"
              onClick={(e) => onToggleExpand(e, node.id, node)}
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

        {/* 子节点 - 只有展开时才渲染 */}
        {hasChildren && isExpanded && (
          <div>
            {node.children!.map((child) => renderNode(child, level + 1))}
          </div>
        )}
      </div>
    )
  })
  
  TreeNodeItem.displayName = 'TreeNodeItem'

  const renderNode = (node: TreeNode, level: number = 0) => {
    const isExpanded = expandedNodes.has(node.id)
    // 标准化路径比较（处理下划线 vs 空格）
    const normalizedSelectedPath = selectedPath?.replace(/_/g, ' ') || ''
    const normalizedNodePath = node.path.replace(/_/g, ' ')
    const isSelected = normalizedSelectedPath === normalizedNodePath

    return (
      <TreeNodeItem
        key={node.id}
        node={node}
        level={level}
        isExpanded={isExpanded}
        isSelected={isSelected}
        onNodeClick={handleNodeClick}
        onToggleExpand={handleToggleExpand}
      />
    )
  }

  // 性能监控（仅开发环境）- 必须在 return 之前
  useEffect(() => {
    if (typeof window !== 'undefined' && process.env.NODE_ENV === 'development' && tree.length > 0) {
      const renderStart = performance.now()
      requestAnimationFrame(() => {
        const renderTime = performance.now() - renderStart
        console.log(`🎨 文件树渲染完成: ${renderTime.toFixed(2)}ms`)
      })
    }
  }, [tree, expandedNodes])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-3">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <div className="text-sm text-muted-foreground">正在加载文件目录...</div>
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
