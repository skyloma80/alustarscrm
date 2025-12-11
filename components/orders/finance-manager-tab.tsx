"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { 
  DollarSign, 
  Plus, 
  CheckCircle2, 
  XCircle,
  Clock,
  Eye,
  Edit,
  Trash2,
  AlertCircle,
  FileText,
  Download,
  Upload
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { format } from "date-fns"
import { PaymentRecordDialog } from "./payment-record-dialog"

interface Payment {
  id: string
  payment_type: string
  amount: number
  currency: string
  payment_date: string
  payment_method?: string
  bank_reference?: string
  receiving_bank?: string
  receipt_files?: string[]
  verification_status: 'pending' | 'verified' | 'rejected'
  verified_by?: string
  verified_at?: string
  notes?: string
  created_at: string
}

interface Statistics {
  total_amount: number
  total_received: number
  pending_amount: number
  remaining_amount: number
  payment_count: number
  verified_count: number
  pending_count: number
  rejected_count: number
}

interface FinanceManagerTabProps {
  orderId: string
  orderNumber: string
  orderCurrency: string
  onPaymentUpdate?: () => void
}

const PAYMENT_TYPE_LABELS: Record<string, string> = {
  deposit: '定金',
  progress: '进度款',
  final: '尾款',
  full: '全款'
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  'T/T': 'T/T (电汇)',
  'L/C': 'L/C (信用证)',
  'PayPal': 'PayPal',
  'Western Union': 'Western Union',
  'LianLian': 'LianLian (连连支付)',
  'Payoneer': 'Payoneer (派安盈)',
  'PingPong': 'PingPong (乒乓金融)',
  'Cash': '现金',
  'Other': '其他'
}

export function FinanceManagerTab({ 
  orderId, 
  orderNumber, 
  orderCurrency,
  onPaymentUpdate 
}: FinanceManagerTabProps) {
  const { toast } = useToast()
  const [loading, setLoading] = useState(true)
  const [payments, setPayments] = useState<Payment[]>([])
  const [statistics, setStatistics] = useState<Statistics | null>(null)
  const [showRecordDialog, setShowRecordDialog] = useState(false)
  const [showVerifyDialog, setShowVerifyDialog] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)
  const [verifyAction, setVerifyAction] = useState<'approve' | 'reject'>('approve')
  const [rejectReason, setRejectReason] = useState('')
  const [verifying, setVerifying] = useState(false)
  const [showReceiptDialog, setShowReceiptDialog] = useState(false)
  const [receiptMode, setReceiptMode] = useState<'preview' | 'upload'>('preview')
  // 存储网盘文件检查结果：{ paymentId: { hasFiles, fileCount } }
  const [diskFilesCheck, setDiskFilesCheck] = useState<Record<string, { hasFiles: boolean, fileCount: number }>>({})

  useEffect(() => {
    fetchPayments()
  }, [orderId])

  const fetchPayments = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders/${orderId}/payments`)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '获取收付款记录失败')
      }

      setPayments(data.payments || [])
      setStatistics(data.statistics)

      // 检查网盘中的文件（不依赖数据库）
      checkDiskFiles()
    } catch (error) {
      console.error('获取收付款记录失败:', error)
      toast({
        title: "加载失败",
        description: "无法加载收付款记录",
        variant: "destructive"
      })
    } finally {
      setLoading(false)
    }
  }

  // 检查网盘中是否有收款凭证文件（按收款类型分别检查）
  const checkDiskFiles = async () => {
    try {
      // 调用不带 paymentType 参数，获取所有类型的检查结果
      const response = await fetch(`/api/orders/${orderId}/receipts/check`)
      const data = await response.json()

      if (response.ok && data.success && data.results) {
        // 为每个收款记录根据其类型设置检查结果
        const checksMap: Record<string, { hasFiles: boolean, fileCount: number }> = {}
        
        payments.forEach(payment => {
          const typeResult = data.results[payment.payment_type]
          if (typeResult) {
            checksMap[payment.id] = {
              hasFiles: typeResult.hasFiles,
              fileCount: typeResult.fileCount
            }
          } else {
            checksMap[payment.id] = {
              hasFiles: false,
              fileCount: 0
            }
          }
        })
        
        setDiskFilesCheck(checksMap)
        console.log('✅ 网盘文件检查完成:', checksMap)
      }
    } catch (error) {
      console.error('检查网盘文件失败:', error)
    }
  }

  const handleRecordSuccess = async () => {
    console.log('💾 记录收款成功，准备重新检查文件...')
    await fetchPayments()
    
    // 延迟检查网盘文件，确保文件已同步
    setTimeout(async () => {
      console.log('🔄 延迟3秒后检查网盘文件...')
      await checkDiskFiles()
    }, 3000)  // 延迟3秒，确保文件同步完成
    
    if (onPaymentUpdate) {
      onPaymentUpdate()
    }
  }

  const handleVerify = (payment: Payment, action: 'approve' | 'reject') => {
    setSelectedPayment(payment)
    setVerifyAction(action)
    setRejectReason('')
    setShowVerifyDialog(true)
  }

  const handleVerifyConfirm = async () => {
    if (!selectedPayment) return

    if (verifyAction === 'reject' && !rejectReason.trim()) {
      toast({
        title: "请填写拒绝原因",
        variant: "destructive"
      })
      return
    }

    setVerifying(true)

    try {
      const response = await fetch(
        `/api/orders/${orderId}/payments/${selectedPayment.id}/verify`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: verifyAction,
            reason: verifyAction === 'reject' ? rejectReason : undefined
          })
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '审核失败')
      }

      toast({
        title: verifyAction === 'approve' ? "审核通过" : "已拒绝",
        description: data.message
      })

      setShowVerifyDialog(false)
      fetchPayments()
      
      if (onPaymentUpdate) {
        onPaymentUpdate()
      }
    } catch (error: any) {
      console.error('审核失败:', error)
      toast({
        title: "审核失败",
        description: error.message,
        variant: "destructive"
      })
    } finally {
      setVerifying(false)
    }
  }

  const handleReceiptClick = async (payment: Payment) => {
    // 检查网盘中是否有文件
    const hasFiles = diskFilesCheck[payment.id]?.hasFiles
    
    if (hasFiles) {
      try {
        // 获取该收款类型的网盘路径信息
        const response = await fetch(`/api/orders/${orderId}/receipts/check?paymentType=${payment.payment_type}`)
        const data = await response.json()
        
        if (response.ok && data.success && data.folderPath) {
          // 跳转到网盘的该收款类型文件夹
          window.open(`/disk?path=${encodeURIComponent(data.folderPath)}`, '_blank')
        } else {
          throw new Error('无法获取文件路径')
        }
      } catch (error) {
        console.error('❌ 打开网盘失败:', error)
        toast({
          title: "打开失败",
          description: error instanceof Error ? error.message : "无法打开网盘目录",
          variant: "destructive"
        })
      }
    } else {
      // 没有凭证，提示需要编辑记录上传
      toast({
        title: "暂无凭证",
        description: "请编辑收款记录并上传凭证",
        variant: "destructive"
      })
    }
  }

  const handleDelete = async (paymentId: string) => {
    if (!confirm('确定要删除这条收款记录吗？')) return

    try {
      const response = await fetch(`/api/orders/${orderId}/payments/${paymentId}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || '删除失败')
      }

      toast({
        title: "删除成功",
        description: "收款记录已删除"
      })

      fetchPayments()
      
      if (onPaymentUpdate) {
        onPaymentUpdate()
      }
    } catch (error: any) {
      console.error('删除失败:', error)
      toast({
        title: "删除失败",
        description: error.message,
        variant: "destructive"
      })
    }
  }

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      'USD': '$',
      'CNY': '¥',
      'EUR': '€',
      'GBP': '£',
      'JPY': '¥'
    }
    return symbols[currency] || currency
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">加载中...</p>
        </div>
      </div>
    )
  }

  const currencySymbol = getCurrencySymbol(orderCurrency)

  return (
    <div className="space-y-6">
      {/* 财务统计 */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              订单总额
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {currencySymbol}{statistics?.total_amount.toFixed(2) || '0.00'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">{orderCurrency}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              已收款
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {currencySymbol}{statistics?.total_received.toFixed(2) || '0.00'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {statistics?.verified_count || 0} 笔已核实
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              待审核
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {currencySymbol}{statistics?.pending_amount.toFixed(2) || '0.00'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {statistics?.pending_count || 0} 笔待审核
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              未收款
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {currencySymbol}{statistics?.remaining_amount.toFixed(2) || '0.00'}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              剩余应收
            </p>
          </CardContent>
        </Card>
      </div>

      {/* 收付款记录 */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>收付款记录</CardTitle>
              <CardDescription>
                管理订单的收款记录和凭证
              </CardDescription>
            </div>
            <Button onClick={() => setShowRecordDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              记录收款
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {payments.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <DollarSign className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>暂无收付款记录</p>
              <Button 
                variant="outline" 
                className="mt-4"
                onClick={() => setShowRecordDialog(true)}
              >
                记录第一笔收款
              </Button>
            </div>
          ) : (
            <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent border-b">
                    <TableHead className="font-semibold">收款类型</TableHead>
                    <TableHead className="font-semibold">金额</TableHead>
                    <TableHead className="font-semibold">收款日期</TableHead>
                    <TableHead className="font-semibold">付款方式</TableHead>
                    <TableHead className="font-semibold">银行流水号</TableHead>
                    <TableHead className="font-semibold">凭证</TableHead>
                    <TableHead className="font-semibold">状态</TableHead>
                    <TableHead className="text-right font-semibold">操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.map((payment) => (
                    <TableRow key={payment.id} className="hover:bg-muted/50">
                      <TableCell>
                        <Badge variant="outline" className="font-medium">
                          {PAYMENT_TYPE_LABELS[payment.payment_type] || payment.payment_type}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-semibold">
                        {currencySymbol}{payment.amount.toFixed(2)}
                      </TableCell>
                      <TableCell>
                        {format(new Date(payment.payment_date), 'yyyy-MM-dd')}
                      </TableCell>
                      <TableCell>
                        {PAYMENT_METHOD_LABELS[payment.payment_method || ''] || payment.payment_method || '-'}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {payment.bank_reference || '-'}
                      </TableCell>
                      <TableCell 
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => handleReceiptClick(payment)}
                        title={diskFilesCheck[payment.id]?.hasFiles ? "点击查看凭证" : "点击上传凭证"}
                      >
                        {diskFilesCheck[payment.id]?.hasFiles ? (
                          <Badge variant="outline" className="bg-green-50 hover:bg-green-100 transition-colors">
                            <FileText className="h-3 w-3 mr-1" />
                            {diskFilesCheck[payment.id].fileCount} 个文件
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-red-50 text-red-600 hover:bg-red-100 transition-colors">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            未上传
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        {payment.verification_status === 'verified' && (
                          <Badge className="bg-green-500">
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            已核实
                          </Badge>
                        )}
                        {payment.verification_status === 'pending' && (
                          <Badge variant="secondary">
                            <Clock className="h-3 w-3 mr-1" />
                            待审核
                          </Badge>
                        )}
                        {payment.verification_status === 'rejected' && (
                          <Badge variant="destructive">
                            <XCircle className="h-3 w-3 mr-1" />
                            已拒绝
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          {payment.verification_status === 'pending' && (
                            <>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleVerify(payment, 'approve')}
                              >
                                <CheckCircle2 className="h-4 w-4 text-green-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleVerify(payment, 'reject')}
                              >
                                <XCircle className="h-4 w-4 text-red-600" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDelete(payment.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </>
                          )}
                          {payment.verification_status !== 'pending' && (
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
          )}
        </CardContent>
      </Card>

      {/* 记录收款对话框 */}
      <PaymentRecordDialog
        open={showRecordDialog}
        onOpenChange={setShowRecordDialog}
        orderId={orderId}
        orderNumber={orderNumber}
        orderCurrency={orderCurrency}
        onSuccess={handleRecordSuccess}
      />

      {/* 审核对话框 */}
      <Dialog open={showVerifyDialog} onOpenChange={setShowVerifyDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {verifyAction === 'approve' ? '审核通过' : '拒绝收款'}
            </DialogTitle>
            <DialogDescription>
              {selectedPayment && (
                <>
                  收款类型：{PAYMENT_TYPE_LABELS[selectedPayment.payment_type]}
                  <br />
                  收款金额：{currencySymbol}{selectedPayment.amount.toFixed(2)}
                  <br />
                  收款凭证：
                  {diskFilesCheck[selectedPayment.id]?.hasFiles ? (
                    <span className="text-green-600 font-medium">
                      已上传 {diskFilesCheck[selectedPayment.id].fileCount} 个文件
                    </span>
                  ) : (
                    <span className="text-red-600 font-medium">未上传</span>
                  )}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {verifyAction === 'reject' && (
            <div className="space-y-2">
              <Label htmlFor="reject_reason">拒绝原因 *</Label>
              <Textarea
                id="reject_reason"
                placeholder="请说明拒绝的原因..."
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </div>
          )}

          {verifyAction === 'approve' && selectedPayment && !diskFilesCheck[selectedPayment.id]?.hasFiles && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>警告：</strong>该笔收款未上传凭证！审核通过前必须上传收款凭证。
              </AlertDescription>
            </Alert>
          )}
          {verifyAction === 'approve' && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                审核通过后，该笔收款将计入已收款金额，无法撤销。
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowVerifyDialog(false)}
              disabled={verifying}
            >
              取消
            </Button>
            <Button
              variant={verifyAction === 'approve' ? 'default' : 'destructive'}
              onClick={handleVerifyConfirm}
              disabled={verifying}
            >
              {verifying ? '处理中...' : verifyAction === 'approve' ? '确认通过' : '确认拒绝'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 凭证预览/上传对话框 */}
      <Dialog open={showReceiptDialog} onOpenChange={setShowReceiptDialog}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {receiptMode === 'preview' ? '收款凭证预览' : '上传收款凭证'}
            </DialogTitle>
            <DialogDescription>
              {selectedPayment && (
                <>
                  收款类型：{PAYMENT_TYPE_LABELS[selectedPayment.payment_type]}
                  <br />
                  收款金额：{currencySymbol}{selectedPayment.amount.toFixed(2)}
                  <br />
                  收款日期：{format(new Date(selectedPayment.payment_date), 'yyyy-MM-dd')}
                </>
              )}
            </DialogDescription>
          </DialogHeader>

          {receiptMode === 'preview' && selectedPayment?.receipt_files && (
            <div className="space-y-4">
              {selectedPayment.receipt_files.map((file, index) => (
                <div key={index} className="border rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">凭证 {index + 1}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        // 下载文件
                        const link = document.createElement('a')
                        link.href = file
                        link.download = `receipt-${index + 1}`
                        link.click()
                      }}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      下载
                    </Button>
                  </div>
                  {file.startsWith('data:image') ? (
                    <img 
                      src={file} 
                      alt={`凭证 ${index + 1}`}
                      className="w-full rounded border"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-32 bg-gray-100 rounded">
                      <FileText className="h-12 w-12 text-gray-400" />
                      <span className="ml-2 text-gray-600">PDF 文件</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {receiptMode === 'upload' && (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  该笔收款暂无凭证，请上传银行回单或支付截图等凭证文件。
                </AlertDescription>
              </Alert>
              <div className="text-center py-8 text-muted-foreground">
                <Upload className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>文件上传功能待完善</p>
                <p className="text-sm mt-2">
                  建议：编辑收款记录时上传凭证
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setShowReceiptDialog(false)}
            >
              关闭
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
