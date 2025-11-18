"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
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
import {
  RefreshCw,
  Info,
  Mail,
  Calculator,
  MessageCircle,
  FileText,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { generateInquiry, getContactsByCategory, Contact } from "@/lib/services/inquiry-template-service"

// 使用any类型避免接口冲突，实际类型由父组件保证
interface CostBudgetTableProps {
  items: any[]
  onUpdateItem: (itemId: string, updates: any) => Promise<void>
  onRefreshProductCost: () => Promise<void>
}

export default function CostBudgetTable({
  items,
  onUpdateItem,
  onRefreshProductCost,
}: CostBudgetTableProps) {
  const [savingId, setSavingId] = useState<string | null>(null)

  // 按类别分组
  const categories = [
    { key: 'PRODUCT_COST', name: '📦 产品成本', color: 'bg-blue-50' },
    { key: 'PRODUCTION', name: '🏭 生产备货', color: 'bg-indigo-50' },
    { key: 'DOMESTIC_LOGISTICS', name: '🚛 国内物流', color: 'bg-green-50' },
    { key: 'INTERNATIONAL_LOGISTICS', name: '🚢 国际物流', color: 'bg-purple-50' },
    { key: 'CUSTOMS_DUTIES', name: '📋 关税清关', color: 'bg-orange-50' },
    { key: 'INSURANCE_FINANCE', name: '💼 保险金融', color: 'bg-yellow-50' },
    { key: 'OTHER', name: '📌 其他费用', color: 'bg-gray-50' },
  ]

  // 实时保存函数
  const handleFieldChange = async (itemId: string, field: string, value: any) => {
    setSavingId(itemId)
    try {
      // 如果是产品成本项的数量字段，需要同时更新金额字段
      const item = items.find(i => i.id === itemId)
      if (item?.is_product_cost && field === 'quantity') {
        const newAmount = value * (item.unit_price || 0)
        await onUpdateItem(itemId, { 
          [field]: value,
          estimated_amount: newAmount,
          confirmed_amount: newAmount
        })
      } else {
        await onUpdateItem(itemId, { [field]: value })
      }
    } finally {
      setSavingId(null)
    }
  }

  // 失焦保存
  const handleBlur = async (itemId: string, field: string, currentValue: any, originalValue: any) => {
    if (currentValue !== originalValue) {
      await handleFieldChange(itemId, field, currentValue)
    }
  }

  const getCategoryItems = (category: string) => {
    // 对于PRODUCT_COST类别，显示所有is_product_cost=true的项
    if (category === 'PRODUCT_COST') {
      return items.filter(item => item.is_product_cost === true)
    }
    // 其他类别按原有逻辑，但排除产品成本项
    return items.filter(item => item.category === category && !item.is_product_cost)
  }

  const getCategoryTotal = (category: string, field: 'estimated_amount' | 'quoted_amount' | 'confirmed_amount') => {
    const categoryItems = getCategoryItems(category)
    // 对于产品成本项，使用quantity * unit_price计算
    if (category === 'PRODUCT_COST') {
      return categoryItems.reduce((sum, item) => {
        const amount = (item.quantity || 0) * (item.unit_price || 0)
        return sum + amount
      }, 0)
    }
    return categoryItems.reduce((sum, item) => sum + (item[field] || 0), 0)
  }

  const grandTotal = {
    estimated: items.reduce((sum, item) => {
      // 产品成本项使用quantity * unit_price，其他项使用estimated_amount
      if (item.is_product_cost) {
        return sum + ((item.quantity || 0) * (item.unit_price || 0))
      }
      return sum + (item.estimated_amount || 0)
    }, 0),
    quoted: items.reduce((sum, item) => {
      if (item.is_product_cost) {
        return sum + ((item.quantity || 0) * (item.unit_price || 0))
      }
      return sum + (item.quoted_amount || 0)
    }, 0),
    confirmed: items.reduce((sum, item) => {
      if (item.is_product_cost) {
        return sum + ((item.quantity || 0) * (item.unit_price || 0))
      }
      return sum + (item.confirmed_amount || 0)
    }, 0),
  }

  const renderEditableCell = (item: any, field: string) => {
    const isSaving = savingId === item.id
    const originalValue = item[field] || 0

    return (
      <div className="relative">
        <Input
          type="number"
          defaultValue={originalValue}
          onBlur={(e) => {
            const newValue = parseFloat(e.target.value) || 0
            handleBlur(item.id, field, newValue, originalValue)
          }}
          className="h-8 w-full font-mono text-right"
          disabled={isSaving}
        />
        {isSaving && (
          <div className="absolute right-2 top-1/2 -translate-y-1/2">
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          </div>
        )}
      </div>
    )
  }

  const renderProductCostRow = (item: any) => {
    const isSaving = savingId === item.id
    
    return (
      <TableRow key={item.id} className="hover:bg-gray-50/50">
        <TableCell className="font-medium">
          {item.product_name || item.item_name || '-'}
        </TableCell>
        
        <TableCell>
          {item.supplier_name || '-'}
        </TableCell>
        
        <TableCell className="text-center">
          {renderEditableCell(item, 'quantity')}
        </TableCell>
        
        <TableCell className="text-right font-mono">
          {(item.unit_price || 0).toFixed(2)}
        </TableCell>
        
        <TableCell>
          {item.currency || 'CNY'}
        </TableCell>
      </TableRow>
    )
  }

  // 获取费用项的快捷操作选项
  const getActionOptions = (item: any) => {
    const category = item.category
    const options = []

    // 根据费用类别提供不同的操作
    if (category === 'DOMESTIC_LOGISTICS') {
      // 国内物流：询价、微信估价
      options.push(
        { icon: Mail, label: '发送询价邮件', action: 'email', color: 'text-blue-600' },
        { icon: MessageCircle, label: '微信询价', action: 'wechat', color: 'text-green-600' },
        { icon: Calculator, label: '在线估算', action: 'calculate', color: 'text-purple-600' }
      )
    } else if (category === 'INTERNATIONAL_LOGISTICS') {
      // 国际物流：货代询价
      options.push(
        { icon: Mail, label: '发送询价邮件', action: 'email', color: 'text-blue-600' },
        { icon: Calculator, label: '运费估算', action: 'calculate', color: 'text-purple-600' },
        { icon: FileText, label: '查看运价表', action: 'price_list', color: 'text-orange-600' }
      )
    } else if (category === 'CUSTOMS_DUTIES') {
      // 关税清关：估算、查询
      options.push(
        { icon: Calculator, label: '关税估算', action: 'calculate', color: 'text-purple-600' },
        { icon: FileText, label: '查询税率', action: 'tax_rate', color: 'text-orange-600' }
      )
    } else if (category === 'INSURANCE_FINANCE') {
      // 保险金融：询价、估算
      options.push(
        { icon: Mail, label: '保险询价', action: 'email', color: 'text-blue-600' },
        { icon: Calculator, label: '费用估算', action: 'calculate', color: 'text-purple-600' }
      )
    } else {
      // 其他类别：通用操作
      options.push(
        { icon: Mail, label: '发送询价', action: 'email', color: 'text-blue-600' },
        { icon: Calculator, label: '在线估算', action: 'calculate', color: 'text-purple-600' }
      )
    }

    return options
  }

  // 处理操作点击
  const handleAction = async (item: any, action: string) => {
    const inquiryData = {
      itemName: item.item_name,
      category: item.category,
      estimatedAmount: item.estimated_amount,
      notes: item.notes
    }

    switch (action) {
      case 'email':
        // 发送询价邮件
        const contacts = await getContactsByCategory(item.category)
        if (contacts.length === 0) {
          window.alert('暂无该类别的联系人，请先在供应商管理中添加联系人')
          return
        }
        
        const emailContent = generateInquiry(item.item_name, inquiryData, 'email') as { subject: string; body: string }
        const contact = contacts[0] // 默认选择第一个联系人
        
        if (!contact.email) {
          window.alert(`联系人 ${contact.name}（${contact.company}）没有设置邮箱地址`)
          return
        }
        
        // 构建mailto链接
        const mailtoLink = `mailto:${contact.email}?subject=${encodeURIComponent(emailContent.subject)}&body=${encodeURIComponent(emailContent.body)}`
        
        // 打开邮件客户端
        window.location.href = mailtoLink
        
        console.log('📧 发送询价邮件到:', contact.company, contact.name)
        break
        
      case 'wechat':
        // 微信询价
        const wechatContacts = await getContactsByCategory(item.category)
        const wechatMessage = generateInquiry(item.item_name, inquiryData, 'wechat') as string
        
        // 复制到剪贴板
        navigator.clipboard.writeText(wechatMessage)
        
        // 显示联系人信息
        const wechatContact = wechatContacts[0]
        if (wechatContact) {
          const contactInfo = [
            '询价信息已复制到剪贴板！',
            '',
            '推荐联系人：',
            `公司：${wechatContact.company}`,
            `姓名：${wechatContact.name}`,
          ]
          
          if (wechatContact.position) {
            contactInfo.push(`职位：${wechatContact.position}`)
          }
          if (wechatContact.wechat) {
            contactInfo.push(`微信：${wechatContact.wechat}`)
          }
          if (wechatContact.phone) {
            contactInfo.push(`电话：${wechatContact.phone}`)
          }
          
          contactInfo.push('', '请打开微信发送')
          
          window.alert(contactInfo.join('\n'))
        } else {
          window.alert('询价信息已复制到剪贴板！\n\n暂无联系人，请打开微信发送')
        }
        break
        
      case 'calculate':
        // 打开估算工具
        console.log('🧮 打开估算工具:', inquiryData)
        window.alert(`打开"${item.item_name}"的费用估算工具\n\n功能开发中...`)
        break
        
      case 'price_list':
        // 查看价格表
        console.log('📋 查看价格表:', inquiryData)
        window.alert('查看运价表\n\n功能开发中...')
        break
        
      case 'tax_rate':
        // 查询税率
        console.log('📊 查询税率:', inquiryData)
        window.alert('查询关税税率\n\n功能开发中...')
        break
        
      default:
        break
    }
  }

  const renderNormalRow = (item: any) => {
    const isSaving = savingId === item.id
    const actionOptions = getActionOptions(item)

    return (
      <TableRow 
        key={item.id}
        className="hover:bg-gray-50/50"
      >
        <TableCell className="font-medium">
          <div className="flex items-center gap-2">
            <span>{item.item_name}</span>
          </div>
          {item.notes && (
            <div className="text-xs text-muted-foreground mt-1">
              {item.notes}
            </div>
          )}
        </TableCell>
        
        <TableCell className="text-right">
          {renderEditableCell(item, 'estimated_amount')}
        </TableCell>
        
        <TableCell className="text-right">
          {renderEditableCell(item, 'quoted_amount')}
        </TableCell>
        
        <TableCell className="text-right">
          {renderEditableCell(item, 'confirmed_amount')}
        </TableCell>
        
        <TableCell className="text-center">
          {isSaving ? (
            <Badge variant="outline" className="text-xs">保存中...</Badge>
          ) : (
            <Badge 
              variant={item.confirmed_amount > 0 ? 'default' : 'outline'}
              className="text-xs"
            >
              {item.confirmed_amount > 0 ? '已确认' : 
               item.quoted_amount > 0 ? '已询价' : '待填'}
            </Badge>
          )}
        </TableCell>
        
        <TableCell>
          <div className="flex items-center gap-2">
            {actionOptions.map((option, index) => (
              <Button
                key={index}
                variant="ghost"
                size="sm"
                onClick={() => handleAction(item, option.action)}
                className={`h-8 px-2 ${option.color} hover:bg-gray-100`}
                title={option.label}
              >
                <option.icon className="h-4 w-4" />
              </Button>
            ))}
          </div>
        </TableCell>
      </TableRow>
    )
  }

  return (
    <div className="space-y-6">
      {categories.map(category => {
        const categoryItems = getCategoryItems(category.key)
        if (categoryItems.length === 0) return null

        // 将产品成本排在第一位
        const sortedItems = [...categoryItems].sort((a, b) => {
          if (a.is_product_cost && !b.is_product_cost) return -1
          if (!a.is_product_cost && b.is_product_cost) return 1
          return 0
        })

        return (
          <div key={category.key} className="space-y-3">
            {/* 类别标题 */}
            <div className={`flex items-center justify-between p-3 rounded-lg ${category.color}`}>
              <h3 className="font-semibold flex items-center gap-2">
                {category.name}
                <Badge variant="outline" className="text-xs">
                  {categoryItems.length} 项
                </Badge>
              </h3>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-muted-foreground">
                  估算: <span className="font-mono font-semibold">¥{getCategoryTotal(category.key, 'estimated_amount').toLocaleString()}</span>
                </span>
                <span className="text-muted-foreground">
                  报价: <span className="font-mono font-semibold">¥{getCategoryTotal(category.key, 'quoted_amount').toLocaleString()}</span>
                </span>
                <span className="text-blue-600">
                  确认: <span className="font-mono font-semibold">¥{getCategoryTotal(category.key, 'confirmed_amount').toLocaleString()}</span>
                </span>
              </div>
            </div>

            {/* 费用项表格 */}
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/50">
                    {category.key === 'PRODUCT_COST' ? (
                      // 产品成本项的表头
                      <>
                        <TableHead className="w-[25%]">产品名</TableHead>
                        <TableHead className="w-[20%]">供应商</TableHead>
                        <TableHead className="text-center w-[15%]">数量</TableHead>
                        <TableHead className="text-right w-[20%]">单价</TableHead>
                        <TableHead className="w-[20%]">币种</TableHead>
                      </>
                    ) : (
                      // 普通费用项的表头
                      <>
                        <TableHead className="w-[30%]">费用项目</TableHead>
                        <TableHead className="text-right w-[15%]">估算金额</TableHead>
                        <TableHead className="text-right w-[15%]">报价金额</TableHead>
                        <TableHead className="text-right w-[15%]">确认金额</TableHead>
                        <TableHead className="text-center w-[10%]">状态</TableHead>
                        <TableHead className="w-[15%]">操作</TableHead>
                      </>
                    )}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedItems.map(item => 
                    item.is_product_cost ? renderProductCostRow(item) : renderNormalRow(item)
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )
      })}

      {/* 总计行 */}
      <div className="border-t-2 border-gray-300 pt-4">
        <Table>
          <TableBody>
            <TableRow className="bg-gray-100 font-bold">
              <TableCell className="w-[30%]">
                <span className="text-lg">总计</span>
              </TableCell>
              <TableCell className="text-right w-[15%]">
                <span className="text-lg font-mono">¥{grandTotal.estimated.toLocaleString()}</span>
              </TableCell>
              <TableCell className="text-right w-[15%]">
                <span className="text-lg font-mono">¥{grandTotal.quoted.toLocaleString()}</span>
              </TableCell>
              <TableCell className="text-right w-[15%]">
                <span className="text-lg font-mono text-blue-600">¥{grandTotal.confirmed.toLocaleString()}</span>
              </TableCell>
              <TableCell className="w-[10%]"></TableCell>
              <TableCell className="w-[15%]"></TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
