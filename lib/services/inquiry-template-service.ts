/**
 * 询价模板服务
 * 为不同费用类别提供标准化的询价模板
 */

export interface InquiryTemplate {
  category: string
  name: string
  emailSubject: string
  emailBody: string
  wechatMessage: string
  requiredFields: string[]
}

export interface InquiryData {
  itemName: string
  category: string
  estimatedAmount?: number
  quotedAmount?: number
  notes?: string
  projectInfo?: {
    projectNumber?: string
    projectName?: string
    customerName?: string
  }
  shippingInfo?: {
    loadingPort?: string
    destinationPort?: string
    weight?: number
    volume?: number
    containerType?: string
  }
}

export interface Contact {
  id: string
  name: string
  company: string
  email?: string
  phone?: string
  wechat?: string
  position?: string
  notes?: string
  type: 'logistics' | 'customs' | 'insurance' | 'supplier'
}

/**
 * 询价模板库
 */
export const INQUIRY_TEMPLATES: Record<string, InquiryTemplate> = {
  // 国内运费
  DOMESTIC_TRANSPORT: {
    category: 'DOMESTIC_LOGISTICS',
    name: '国内运费',
    emailSubject: '【询价】国内货物运输报价 - {projectName}',
    emailBody: `您好！

我司现有一批货物需要运输，详情如下：

【货物信息】
起运地：{origin}
目的地：{destination}
预计重量：{weight} kg
预计体积：{volume} m³

【运输要求】
时效要求：{timeRequirement}
备注：{notes}

【费用预算】
估算金额：¥{estimatedAmount}

请提供详细运输报价方案，谢谢！`,
    wechatMessage: `【货运询价】
{origin} → {destination}
重量{weight}kg，体积{volume}m³
时效：{timeRequirement}
预算¥{estimatedAmount}
{notes}
请报价，谢谢！`,
    requiredFields: ['origin', 'destination', 'weight', 'volume']
  },

  // 仓储费
  WAREHOUSE_FEE: {
    category: 'DOMESTIC_LOGISTICS',
    name: '仓储费',
    emailSubject: '【询价】仓储服务报价 - {projectName}',
    emailBody: `您好！

我司需要仓储服务，详情如下：

【仓储需求】
货物类型：{cargoType}
存储时间：{storageDuration}
预计重量：{weight} kg
预计体积：{volume} m³
备注：{notes}

【费用预算】
估算金额：¥{estimatedAmount}

请提供仓储报价方案，谢谢！`,
    wechatMessage: `【仓储询价】
货物：{cargoType}
时长：{storageDuration}
重量{weight}kg，体积{volume}m³
预算¥{estimatedAmount}
{notes}
请报仓储费，谢谢！`,
    requiredFields: ['cargoType', 'storageDuration', 'weight', 'volume']
  },

  // 国际海运费
  INTERNATIONAL_SHIPPING: {
    category: 'INTERNATIONAL_LOGISTICS',
    name: '国际海运费',
    emailSubject: '【RFQ】Ocean Freight Quote - {projectName}',
    emailBody: `Dear Sir/Madam,

We would like to request a quote for ocean freight with the following details:

【Shipment Details】
Port of Loading: {loadingPort}
Port of Destination: {destinationPort}
Cargo Weight: {weight} kg
Cargo Volume: {volume} m³
Container Type: {containerType}

【Requirements】
Incoterm: {incoterm}
Remarks: {notes}

【Budget】
Estimated Amount: {estimatedAmount} USD

Please provide your best quotation. Thank you!

Best regards`,
    wechatMessage: `【国际海运询价】
{loadingPort} → {destinationPort}
{containerType}柜
重量{weight}kg，体积{volume}m³
预算{estimatedAmount}USD
{notes}
请报运费，谢谢！`,
    requiredFields: ['loadingPort', 'destinationPort', 'weight', 'volume', 'containerType']
  },

  // 报关费
  CUSTOMS_CLEARANCE: {
    category: 'CUSTOMS_DUTIES',
    name: '报关费',
    emailSubject: '【询价】报关服务报价 - {projectName}',
    emailBody: `您好！

我司有一批货物需要报关，详情如下：

【货物信息】
货物名称：{cargoName}
HS编码：{hsCode}
货物价值：{cargoValue} USD
数量/重量：{quantity}

【报关要求】
口岸：{port}
备注：{notes}

【费用预算】
估算金额：¥{estimatedAmount}

请提供报关服务报价，谢谢！`,
    wechatMessage: `【报关询价】
货物：{cargoName}
HS编码：{hsCode}
货值{cargoValue}USD
口岸：{port}
预算¥{estimatedAmount}
{notes}
请报报关费，谢谢！`,
    requiredFields: ['cargoName', 'hsCode', 'cargoValue', 'port']
  },

  // 关税估算
  IMPORT_DUTY: {
    category: 'CUSTOMS_DUTIES',
    name: '进口关税',
    emailSubject: '【咨询】进口关税计算 - {projectName}',
    emailBody: `您好！

我司需要了解进口关税，详情如下：

【货物信息】
货物名称：{cargoName}
HS编码：{hsCode}
货物价值：{cargoValue} USD
原产国：{originCountry}

【费用预算】
估算金额：¥{estimatedAmount}

请协助计算关税，谢谢！`,
    wechatMessage: `【关税咨询】
货物：{cargoName}
HS编码：{hsCode}
货值{cargoValue}USD
原产国：{originCountry}
请协助计算关税，谢谢！`,
    requiredFields: ['cargoName', 'hsCode', 'cargoValue']
  },

  // 货物保险
  CARGO_INSURANCE: {
    category: 'INSURANCE_FINANCE',
    name: '货物保险',
    emailSubject: '【询价】货物运输保险报价 - {projectName}',
    emailBody: `您好！

我司需要为货物投保，详情如下：

【货物信息】
货物名称：{cargoName}
货物价值：{cargoValue} USD
运输路线：{route}
运输方式：{transportMode}

【保险要求】
保险类型：{insuranceType}
备注：{notes}

【费用预算】
估算金额：¥{estimatedAmount}

请提供保险报价，谢谢！`,
    wechatMessage: `【货运保险询价】
货物：{cargoName}
货值{cargoValue}USD
路线：{route}
运输方式：{transportMode}
预算¥{estimatedAmount}
{notes}
请报保险费，谢谢！`,
    requiredFields: ['cargoName', 'cargoValue', 'route', 'transportMode']
  },

  // 通用模板
  GENERAL: {
    category: 'OTHER',
    name: '通用询价',
    emailSubject: '【询价】{itemName} - {projectName}',
    emailBody: `您好！

我司需要询价，详情如下：

【询价项目】
项目：{itemName}
详细说明：{notes}

【费用预算】
估算金额：¥{estimatedAmount}

请提供报价，谢谢！`,
    wechatMessage: `【询价】
项目：{itemName}
{notes}
预算¥{estimatedAmount}
请报价，谢谢！`,
    requiredFields: ['itemName']
  }
}

/**
 * 根据费用项名称获取模板
 */
export function getTemplateByItemName(itemName: string): InquiryTemplate {
  const name = itemName.toLowerCase()
  
  if (name.includes('国内运费') || name.includes('国内物流') || name.includes('国内配送')) {
    return INQUIRY_TEMPLATES.DOMESTIC_TRANSPORT
  } else if (name.includes('仓储') || name.includes('仓库')) {
    return INQUIRY_TEMPLATES.WAREHOUSE_FEE
  } else if (name.includes('海运') || name.includes('ocean') || name.includes('shipping')) {
    return INQUIRY_TEMPLATES.INTERNATIONAL_SHIPPING
  } else if (name.includes('报关')) {
    return INQUIRY_TEMPLATES.CUSTOMS_CLEARANCE
  } else if (name.includes('关税') || name.includes('duty')) {
    return INQUIRY_TEMPLATES.IMPORT_DUTY
  } else if (name.includes('保险') || name.includes('insurance')) {
    return INQUIRY_TEMPLATES.CARGO_INSURANCE
  }
  
  return INQUIRY_TEMPLATES.GENERAL
}

/**
 * 填充模板变量
 */
export function fillTemplate(template: string, data: Record<string, any>): string {
  let result = template
  
  Object.keys(data).forEach(key => {
    const value = data[key] ?? ''
    const regex = new RegExp(`\\{${key}\\}`, 'g')
    result = result.replace(regex, String(value))
  })
  
  // 清理未填充的变量
  result = result.replace(/\{[^}]+\}/g, '-')
  
  return result
}

/**
 * 生成询价内容
 */
export function generateInquiry(itemName: string, inquiryData: Partial<InquiryData>, type: 'email' | 'wechat' = 'wechat') {
  const template = getTemplateByItemName(itemName)
  
  const data = {
    itemName: itemName,
    estimatedAmount: inquiryData.estimatedAmount || 0,
    notes: inquiryData.notes || '无',
    projectName: inquiryData.projectInfo?.projectName || '项目',
    projectNumber: inquiryData.projectInfo?.projectNumber || '-',
    customerName: inquiryData.projectInfo?.customerName || '-',
    
    // 物流信息
    origin: '深圳',  // 默认值，实际应从项目信息获取
    destination: '上海',
    weight: inquiryData.shippingInfo?.weight || 1000,
    volume: inquiryData.shippingInfo?.volume || 10,
    timeRequirement: '3-5天',
    
    // 国际物流
    loadingPort: inquiryData.shippingInfo?.loadingPort || 'Shenzhen',
    destinationPort: inquiryData.shippingInfo?.destinationPort || 'Los Angeles',
    containerType: inquiryData.shippingInfo?.containerType || '40HQ',
    incoterm: 'FOB',
    
    // 货物信息
    cargoType: '一般货物',
    cargoName: itemName,
    cargoValue: (inquiryData.estimatedAmount || 0) * 10, // 假设
    storageDuration: '1个月',
    hsCode: '8471.30',
    originCountry: '中国',
    port: '深圳',
    quantity: '1000件',
    
    // 保险
    route: `${inquiryData.shippingInfo?.loadingPort || '深圳'} - ${inquiryData.shippingInfo?.destinationPort || '洛杉矶'}`,
    transportMode: '海运',
    insuranceType: '一切险'
  }
  
  if (type === 'email') {
    return {
      subject: fillTemplate(template.emailSubject, data),
      body: fillTemplate(template.emailBody, data)
    }
  } else {
    return fillTemplate(template.wechatMessage, data)
  }
}

/**
 * 根据类别获取联系人（从数据库读取）
 * 
 * 使用方法：
 * ```typescript
 * const contacts = await getContactsByCategory('DOMESTIC_LOGISTICS')
 * ```
 */
export async function getContactsByCategory(category: string): Promise<Contact[]> {
  try {
    // 动态导入 supabase client 避免循环依赖
    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()
    
    // 根据费用类别映射到联系人类型
    let contactType: string
    
    if (category === 'DOMESTIC_LOGISTICS' || category === 'INTERNATIONAL_LOGISTICS') {
      contactType = 'logistics'
    } else if (category === 'CUSTOMS_DUTIES') {
      contactType = 'customs'
    } else if (category === 'INSURANCE_FINANCE') {
      contactType = 'insurance'
    } else {
      contactType = 'supplier'
    }
    
    // 查询供应商联系人表
    // TODO: 需要确认实际的表名和字段名
    const { data, error } = await supabase
      .from('supplier_contacts')
      .select(`
        id,
        name,
        email,
        phone,
        position,
        wechat,
        notes,
        suppliers (
          id,
          name
        )
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('查询联系人失败:', error)
      return []
    }
    
    // 转换为Contact格式
    const contacts: Contact[] = (data || []).map((item: any) => ({
      id: item.id,
      name: item.name,
      company: item.suppliers?.name || '未知公司',
      email: item.email,
      phone: item.phone,
      wechat: item.wechat,
      position: item.position,
      notes: item.notes,
      type: contactType as any
    }))
    
    return contacts
  } catch (error) {
    console.error('获取联系人失败:', error)
    return []
  }
}

/**
 * 获取所有联系人（用于管理界面）
 */
export async function getAllContacts(): Promise<Contact[]> {
  try {
    const { createClient } = await import('@/lib/supabase/client')
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('supplier_contacts')
      .select(`
        id,
        name,
        email,
        phone,
        position,
        wechat,
        notes,
        suppliers (
          id,
          name
        )
      `)
      .eq('is_active', true)
      .order('name')
    
    if (error) {
      console.error('查询所有联系人失败:', error)
      return []
    }
    
    return (data || []).map((item: any) => ({
      id: item.id,
      name: item.name,
      company: item.suppliers?.name || '未知公司',
      email: item.email,
      phone: item.phone,
      wechat: item.wechat,
      position: item.position,
      notes: item.notes,
      type: 'supplier' as any
    }))
  } catch (error) {
    console.error('获取所有联系人失败:', error)
    return []
  }
}