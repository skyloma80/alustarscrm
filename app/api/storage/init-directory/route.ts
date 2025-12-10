/**
 * 初始化业务实体目录 API
 * 
 * 用途：
 * - 创建客户时调用，创建客户目录
 * - 创建项目时调用，创建项目目录和标准子目录
 * - 创建订单/RFQ等时调用，创建对应实体目录
 */

import { NextRequest, NextResponse } from 'next/server'
import { 
  createCustomerDirectory, 
  createProjectDirectory, 
  createEntityDirectory 
} from '@/lib/supabase/storage-directories'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, customerName, projectName, entityName, directoryType } = body
    
    // 验证必需参数
    if (!type) {
      return NextResponse.json(
        { error: '缺少 type 参数' },
        { status: 400 }
      )
    }
    
    // 根据类型创建对应目录
    switch (type) {
      case 'customer': {
        if (!customerName) {
          return NextResponse.json(
            { error: '缺少 customerName 参数' },
            { status: 400 }
          )
        }
        
        const result = await createCustomerDirectory(customerName)
        
        if (!result.success) {
          return NextResponse.json(
            { error: '创建客户目录失败', details: result.error },
            { status: 500 }
          )
        }
        
        return NextResponse.json({
          success: true,
          message: '客户目录创建成功',
          path: result.path
        })
      }
      
      case 'project': {
        if (!customerName || !projectName) {
          return NextResponse.json(
            { error: '缺少 customerName 或 projectName 参数' },
            { status: 400 }
          )
        }
        
        const result = await createProjectDirectory(customerName, projectName)
        
        if (!result.success) {
          return NextResponse.json(
            { error: '创建项目目录失败', details: result.error },
            { status: 500 }
          )
        }
        
        return NextResponse.json({
          success: true,
          message: '项目目录创建成功',
          path: result.path,
          subdirectories: result.subdirectories
        })
      }
      
      case 'entity': {
        if (!customerName || !projectName || !directoryType || !entityName) {
          return NextResponse.json(
            { error: '缺少必需参数' },
            { status: 400 }
          )
        }
        
        const result = await createEntityDirectory({
          customerName,
          projectName,
          directoryType,
          entityName
        })
        
        if (!result.success) {
          return NextResponse.json(
            { error: '创建实体目录失败', details: result.error },
            { status: 500 }
          )
        }
        
        return NextResponse.json({
          success: true,
          message: `${directoryType} 目录创建成功`,
          path: result.path
        })
      }
      
      default:
        return NextResponse.json(
          { error: '无效的 type 参数，支持: customer, project, entity' },
          { status: 400 }
        )
    }
  } catch (error) {
    console.error('初始化目录失败:', error)
    return NextResponse.json(
      { error: '服务器错误', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
