'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/checkbox'
import { Search, Package, Loader2 } from 'lucide-react'

export interface Product {
  id: string
  sku: string
  part_number?: string
  name: string
  name_cn?: string
  description?: string
  unit: string
  price?: number
  cost?: number
  moq?: number
  product_categories?: {
    name: string
  }
}

export interface ProductSelectItem {
  product_id?: string
  product_name: string
  sku: string
  [key: string]: any // 允许其他字段
}

interface ProductSelectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelectProducts: (items: ProductSelectItem[]) => void
  projectId?: string
  excludeProductIds?: string[] // 排除的产品ID
  excludeItems?: ProductSelectItem[] // 已选中的产品，用于过滤（支持多种匹配方式）
  title?: string // 对话框标题
  description?: string // 对话框描述
  placeholder?: string // 搜索框占位符
  confirmText?: string // 确认按钮文本
  cancelText?: string // 取消按钮文本
  emptyText?: string // 空状态文本
  showChinese?: boolean // 是否显示中文界面
  transformProduct?: (product: Product) => ProductSelectItem // 自定义产品转换函数
}

export function ProductSelectDialog({
  open,
  onOpenChange,
  onSelectProducts,
  projectId,
  excludeProductIds = [],
  excludeItems = [],
  title,
  description,
  placeholder,
  confirmText,
  cancelText,
  emptyText,
  showChinese = true,
  transformProduct,
}: ProductSelectDialogProps) {
  const [products, setProducts] = useState<Product[]>([])
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())
  const [searchTerm, setSearchTerm] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open) {
      loadProducts()
      setSelectedProducts(new Set())
      setSearchTerm('')
    }
  }, [open, projectId])

  const loadProducts = async () => {
    setLoading(true)
    try {
      const url = new URL('/api/products', window.location.origin)
      if (projectId) {
        url.searchParams.append('project_id', projectId)
      }

      const res = await fetch(url.toString())
      if (res.ok) {
        const data = await res.json()
        setProducts(data || [])
      }
    } catch (error) {
      console.error('Error loading products:', error)
    } finally {
      setLoading(false)
    }
  }

  // 创建已选中产品的ID集合，支持按product_id、sku和product_name匹配
  const excludedProductIdsSet = new Set(excludeProductIds)
  const excludedProductIdsFromItems = new Set(excludeItems?.map(item => item.product_id).filter(Boolean))
  const excludedSkus = new Set(excludeItems?.map(item => item.sku).filter(Boolean))
  const excludedNames = new Set(excludeItems?.map(item => item.product_name).filter(Boolean))

  const filteredProducts = products.filter(product => {
    // 过滤掉已选中的产品（通过ID）
    if (excludedProductIdsSet.has(product.id) || excludedProductIdsFromItems.has(product.id)) {
      return false
    }
    
    // 过滤掉已选中的产品（通过SKU或名称）
    if (excludedSkus.has(product.sku) || excludedNames.has(product.name)) {
      return false
    }
    
    // 应用搜索过滤
    return product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           product.name_cn?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
           product.part_number?.toLowerCase().includes(searchTerm.toLowerCase())
  })

  const handleToggleProduct = (productId: string) => {
    const newSelected = new Set(selectedProducts)
    if (newSelected.has(productId)) {
      newSelected.delete(productId)
    } else {
      newSelected.add(productId)
    }
    setSelectedProducts(newSelected)
  }

  const handleConfirm = () => {
    const selectedItems: ProductSelectItem[] = products
      .filter(p => selectedProducts.has(p.id))
      .map(p => {
        if (transformProduct) {
          return transformProduct(p)
        }
        // 默认转换
        return {
          product_id: p.id,
          product_name: showChinese ? (p.name_cn || p.name) : p.name,
          sku: p.sku,
          part_number: p.part_number || '',
          description: p.description || '',
          quantity: p.moq || 1,
          unit: p.unit || 'pcs',
          price: p.price,
          cost: p.cost,
        }
      })

    onSelectProducts(selectedItems)
    setSelectedProducts(new Set())
    onOpenChange(false)
  }

  // 默认文本
  const defaultTitle = showChinese ? '从项目产品库选择产品' : 'Select Products from Library'
  const defaultDescription = showChinese 
    ? '从项目产品库中选择要添加的产品。已选中的产品将不会重复显示。'
    : 'Choose products to add. Selected products will not be displayed again.'
  const defaultPlaceholder = showChinese 
    ? '搜索产品名称、SKU或零件号...'
    : 'Search by product name, SKU, or part number...'
  const defaultConfirmText = showChinese 
    ? `添加 ${selectedProducts.size} 个产品`
    : `Add ${selectedProducts.size} Product${selectedProducts.size !== 1 ? 's' : ''}`
  const defaultCancelText = showChinese ? '取消' : 'Cancel'
  const defaultEmptyText = showChinese 
    ? { title: '未找到产品', description: '请调整搜索条件或确保项目中有产品' }
    : { title: 'No products found', description: 'Try adjusting your search terms' }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            {title || defaultTitle}
          </DialogTitle>
          <DialogDescription>
            {description || defaultDescription}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder={placeholder || defaultPlaceholder}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Product List */}
          <div className="border rounded-lg max-h-96 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
                <p className="text-lg font-medium mb-1">
                  {emptyText || defaultEmptyText.title}
                </p>
                <p className="text-sm">
                  {emptyText ? '' : defaultEmptyText.description}
                </p>
              </div>
            ) : (
              <div className="divide-y">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-start gap-3 p-4 hover:bg-muted cursor-pointer"
                    onClick={() => handleToggleProduct(product.id)}
                  >
                    <Checkbox
                      checked={selectedProducts.has(product.id)}
                      onCheckedChange={() => handleToggleProduct(product.id)}
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">
                            {showChinese ? (product.name_cn || product.name) : product.name}
                          </h4>
                          {showChinese && product.name_cn && product.name && (
                            <p className="text-xs text-muted-foreground">{product.name}</p>
                          )}
                          {!showChinese && product.name_cn && (
                            <p className="text-xs text-muted-foreground">{product.name_cn}</p>
                          )}
                        </div>
                        {product.product_categories && (
                          <span className="text-xs px-2 py-1 bg-muted rounded">
                            {product.product_categories.name}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                        <span>SKU: {product.sku}</span>
                        {product.part_number && (
                          <span>{showChinese ? '零件号' : 'P/N'}: {product.part_number}</span>
                        )}
                        <span>{showChinese ? '单位' : 'Unit'}: {product.unit}</span>
                        {product.moq && <span>MOQ: {product.moq}</span>}
                        {product.cost && (
                          <span>
                            {showChinese ? '成本' : 'Cost'}: ¥{product.cost.toFixed(2)}
                          </span>
                        )}
                        {product.price && (
                          <span>
                            {showChinese ? '价格' : 'Price'}: ¥{product.price.toFixed(2)}
                          </span>
                        )}
                      </div>
                      {product.description && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {product.description}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {cancelText || defaultCancelText}
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={selectedProducts.size === 0}
          >
            {confirmText || defaultConfirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

