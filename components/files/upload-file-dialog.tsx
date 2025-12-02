'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { uploadFileWithHierarchy } from '@/lib/supabase/storage'
import { useToast } from '@/hooks/use-toast'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Badge } from '@/components/ui/badge'
import { Upload, Loader2 } from 'lucide-react'
import type { TreeNode } from './file-tree-nav'

interface UploadFileDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  initialPath?: string
  initialNode?: TreeNode
}

export function UploadFileDialog({
  open,
  onOpenChange,
  onSuccess,
  initialPath,
  initialNode,
}: UploadFileDialogProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [customers, setCustomers] = useState<Array<{ id: string; name: string; short_name?: string }>>([])
  const [projects, setProjects] = useState<Array<{ id: string; name: string }>>([])
  const [products, setProducts] = useState<Array<{ id: string; name: string }>>([])
  const [rfqs, setRfqs] = useState<Array<{ id: string; rfq_number: string }>>([])
  const [orders, setOrders] = useState<Array<{ id: string; po_number: string }>>([])

  const [locationLevel, setLocationLevel] = useState<'customer' | 'project' | 'product' | 'rfq' | 'order'>('project')
  const [selectedCustomerId, setSelectedCustomerId] = useState('')
  const [selectedProjectId, setSelectedProjectId] = useState('')
  const [selectedRefId, setSelectedRefId] = useState('')
  const [documentType, setDocumentType] = useState('general')

  const { toast } = useToast()

  // 预填充初始值
  useEffect(() => {
    if (open && initialNode) {
      if (initialNode.customerId) {
        setSelectedCustomerId(initialNode.customerId)
      }
      if (initialNode.projectId) {
        setSelectedProjectId(initialNode.projectId)
      }
      if (initialNode.type === 'customer') {
        setLocationLevel('customer')
      } else if (initialNode.type === 'project') {
        setLocationLevel('project')
      }
    }
  }, [open, initialNode])

  // 加载客户列表
  useEffect(() => {
    if (open) {
      loadCustomers()
    }
  }, [open])

  // 加载项目列表
  useEffect(() => {
    if (selectedCustomerId) {
      loadProjects(selectedCustomerId)
    } else {
      setProjects([])
      setSelectedProjectId('')
    }
  }, [selectedCustomerId])

  // 加载关联数据
  useEffect(() => {
    if (selectedProjectId) {
      if (locationLevel === 'product') {
        loadProducts(selectedProjectId)
      } else if (locationLevel === 'rfq') {
        loadRFQs(selectedProjectId)
      } else if (locationLevel === 'order') {
        loadOrders(selectedProjectId)
      }
    }
  }, [selectedProjectId, locationLevel])

  const loadCustomers = async () => {
    const supabase = createClient()
    const { data } = await supabase.from('customers').select('id, name, short_name').order('name')
    setCustomers(data || [])
  }

  const loadProjects = async (customerId: string) => {
    const supabase = createClient()
    const { data } = await supabase
      .from('projects')
      .select('id, name')
      .eq('customer_id', customerId)
      .order('name')
    setProjects(data || [])
  }

  const loadProducts = async (projectId: string) => {
    const supabase = createClient()
    const { data } = await supabase
      .from('products')
      .select('id, name')
      .eq('project_id', projectId)
      .order('name')
    setProducts(data || [])
  }

  const loadRFQs = async (projectId: string) => {
    const supabase = createClient()
    const { data } = await supabase
      .from('rfqs')
      .select('id, rfq_number')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
    setRfqs(data || [])
  }

  const loadOrders = async (projectId: string) => {
    const supabase = createClient()
    const { data } = await supabase
      .from('purchase_orders')
      .select('id, po_number')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
    setOrders(data || [])
  }

  const getPreviewPath = () => {
    const customer = customers.find((c) => c.id === selectedCustomerId)
    const project = projects.find((p) => p.id === selectedProjectId)

    if (!customer) return '请选择客户'

    let path = customer.name

    if (locationLevel === 'customer') {
      return `${path}/`
    }

    if (!project) return `${path}/ (请选择项目)`
    path += `/${project.name}`

    if (locationLevel === 'project') {
      return `${path}/`
    }

    if (locationLevel === 'product') {
      const product = products.find((p) => p.id === selectedRefId)
      return product ? `${path}/products/${product.name}/` : `${path}/products/ (请选择产品)`
    }

    if (locationLevel === 'rfq') {
      const rfq = rfqs.find((r) => r.id === selectedRefId)
      return rfq ? `${path}/rfqs/${rfq.rfq_number}/` : `${path}/rfqs/ (请选择RFQ)`
    }

    if (locationLevel === 'order') {
      const order = orders.find((o) => o.id === selectedRefId)
      return order ? `${path}/orders/${order.po_number}/` : `${path}/orders/ (请选择订单)`
    }

    return path
  }

  const handleUpload = async () => {
    if (!selectedFile) {
      toast({
        title: '请选择文件',
        variant: 'destructive',
      })
      return
    }

    if (!selectedCustomerId) {
      toast({
        title: '请选择客户',
        variant: 'destructive',
      })
      return
    }

    if (locationLevel !== 'customer' && !selectedProjectId) {
      toast({
        title: '请选择项目',
        variant: 'destructive',
      })
      return
    }

    if (['product', 'rfq', 'order'].includes(locationLevel) && !selectedRefId) {
      toast({
        title: `请选择${locationLevel === 'product' ? '产品' : locationLevel === 'rfq' ? 'RFQ' : '订单'}`,
        variant: 'destructive',
      })
      return
    }

    setUploading(true)

    try {
      const refId = locationLevel === 'customer' ? selectedCustomerId : 
                    locationLevel === 'project' ? selectedProjectId : 
                    selectedRefId

      const { data, error } = await uploadFileWithHierarchy({
        file: selectedFile,
        scope: locationLevel,
        refId: refId,
        category: documentType as any,
      })

      if (error) throw error

      toast({
        title: '上传成功',
        description: `文件已保存到: ${data?.path}`,
      })

      // 重置表单
      setSelectedFile(null)
      setLocationLevel('project')
      setSelectedCustomerId('')
      setSelectedProjectId('')
      setSelectedRefId('')
      setDocumentType('general')
      onOpenChange(false)
      onSuccess()
    } catch (error) {
      console.error('Upload failed:', error)
      toast({
        title: '上传失败',
        description: error instanceof Error ? error.message : '请重试',
        variant: 'destructive',
      })
    } finally {
      setUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>上传文件到网盘</DialogTitle>
          <DialogDescription>选择文件和上传位置</DialogDescription>
        </DialogHeader>

        <div className="grid gap-6 py-4">
          {/* 文件选择 */}
          <div className="grid gap-2">
            <Label htmlFor="file">选择文件</Label>
            <Input
              id="file"
              type="file"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              disabled={uploading}
            />
            {selectedFile && (
              <p className="text-sm text-muted-foreground">
                已选择: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
              </p>
            )}
          </div>

          {/* 上传位置 */}
          <div className="grid gap-4">
            <Label>上传位置</Label>

            {/* 位置层级选择 */}
            <RadioGroup value={locationLevel} onValueChange={(v: any) => setLocationLevel(v)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="customer" id="level-customer" />
                <Label htmlFor="level-customer" className="font-normal cursor-pointer">
                  客户级文件（存放在客户目录下）
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="project" id="level-project" />
                <Label htmlFor="level-project" className="font-normal cursor-pointer">
                  项目级文件（存放在项目目录下）
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="product" id="level-product" />
                <Label htmlFor="level-product" className="font-normal cursor-pointer">
                  产品文件
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="rfq" id="level-rfq" />
                <Label htmlFor="level-rfq" className="font-normal cursor-pointer">
                  RFQ 文件
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="order" id="level-order" />
                <Label htmlFor="level-order" className="font-normal cursor-pointer">
                  订单文件
                </Label>
              </div>
            </RadioGroup>

            {/* 客户选择 */}
            <div className="grid gap-2">
              <Label>客户</Label>
              <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                <SelectTrigger>
                  <SelectValue placeholder="选择客户" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((customer) => (
                    <SelectItem key={customer.id} value={customer.id}>
                      {customer.short_name || customer.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* 项目选择 */}
            {locationLevel !== 'customer' && (
              <div className="grid gap-2">
                <Label>项目</Label>
                <Select
                  value={selectedProjectId}
                  onValueChange={setSelectedProjectId}
                  disabled={!selectedCustomerId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择项目" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 产品选择 */}
            {locationLevel === 'product' && (
              <div className="grid gap-2">
                <Label>产品</Label>
                <Select
                  value={selectedRefId}
                  onValueChange={setSelectedRefId}
                  disabled={!selectedProjectId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择产品" />
                  </SelectTrigger>
                  <SelectContent>
                    {products.map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* RFQ 选择 */}
            {locationLevel === 'rfq' && (
              <div className="grid gap-2">
                <Label>RFQ</Label>
                <Select
                  value={selectedRefId}
                  onValueChange={setSelectedRefId}
                  disabled={!selectedProjectId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择 RFQ" />
                  </SelectTrigger>
                  <SelectContent>
                    {rfqs.map((rfq) => (
                      <SelectItem key={rfq.id} value={rfq.id}>
                        {rfq.rfq_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 订单选择 */}
            {locationLevel === 'order' && (
              <div className="grid gap-2">
                <Label>订单</Label>
                <Select
                  value={selectedRefId}
                  onValueChange={setSelectedRefId}
                  disabled={!selectedProjectId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="选择订单" />
                  </SelectTrigger>
                  <SelectContent>
                    {orders.map((order) => (
                      <SelectItem key={order.id} value={order.id}>
                        {order.po_number}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* 文档类型 */}
          <div className="grid gap-2">
            <Label>文档类型</Label>
            <Select value={documentType} onValueChange={setDocumentType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="general">通用</SelectItem>
                <SelectItem value="specification">规格书</SelectItem>
                <SelectItem value="quotation">报价单</SelectItem>
                <SelectItem value="pi">形式发票(PI)</SelectItem>
                <SelectItem value="po">采购订单(PO)</SelectItem>
                <SelectItem value="contract">合同</SelectItem>
                <SelectItem value="drawing">图纸</SelectItem>
                <SelectItem value="photo">照片</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 路径预览 */}
          <div className="rounded-lg border p-3 bg-muted/50">
            <div className="text-xs text-muted-foreground mb-1">预览路径:</div>
            <div className="text-sm font-mono">{getPreviewPath()}</div>
            {selectedFile && <div className="text-sm font-mono text-muted-foreground">{selectedFile.name}</div>}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={uploading}>
            取消
          </Button>
          <Button onClick={handleUpload} disabled={uploading || !selectedFile}>
            {uploading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                上传中...
              </>
            ) : (
              <>
                <Upload className="mr-2 h-4 w-4" />
                确认上传
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
