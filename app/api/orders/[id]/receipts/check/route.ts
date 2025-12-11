import { createClient } from "@/lib/supabase/server"
import { NextRequest, NextResponse } from "next/server"
import { generateDiskPath } from "@/lib/utils/disk-paths"

/**
 * 检查网盘中是否有收款凭证文件
 * GET /api/orders/[id]/receipts/check?paymentType=deposit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: orderId } = await params
    const supabase = await createClient()
    
    // 获取查询参数：收款类型
    const { searchParams } = new URL(request.url)
    const paymentType = searchParams.get('paymentType')

    // 验证用户身份
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      )
    }

    // 获取订单信息
    const { data: orderInfo } = await supabase
      .from('orders')
      .select(`
        order_number,
        projects!inner(
          name,
          customers!inner(short_name, name)
        )
      `)
      .eq('id', orderId)
      .single()

    if (!orderInfo) {
      return NextResponse.json(
        { error: "订单不存在" },
        { status: 404 }
      )
    }

    const project = orderInfo.projects as any
    const customer = project.customers
    const customerName = customer.short_name || customer.name
    const projectName = project.name
    const orderNumber = orderInfo.order_number

    // 收款类型映射
    const paymentTypeLabels: Record<string, string> = {
      'deposit': '定金',
      'progress': '进度款',
      'final': '尾款',
      'full': '全款'
    }

    // 如果指定了收款类型，检查该类型的文件夹；否则检查所有类型
    let folderPaths: { type: string, path: string, displayPath: string }[] = []

    if (paymentType && paymentTypeLabels[paymentType]) {
      // 检查特定收款类型
      const typeLabel = paymentTypeLabels[paymentType]
      const folderPath = generateDiskPath({
        customerName,
        projectName,
        businessType: 'Orders',
        fileName: '',  // 只获取文件夹路径
        orderNumber: `${orderNumber}/Receipts/${typeLabel}`
      })
      folderPaths.push({
        type: paymentType,
        path: folderPath,
        displayPath: `${customerName}/${projectName}/Orders/${orderNumber}/Receipts/${typeLabel}`
      })
    } else {
      // 检查所有收款类型
      for (const [type, label] of Object.entries(paymentTypeLabels)) {
        const folderPath = generateDiskPath({
          customerName,
          projectName,
          businessType: 'Orders',
          fileName: '',  // 只获取文件夹路径
          orderNumber: `${orderNumber}/Receipts/${label}`
        })
        folderPaths.push({
          type,
          path: folderPath,
          displayPath: `${customerName}/${projectName}/Orders/${orderNumber}/Receipts/${label}`
        })
      }
    }

    console.log('📂 检查网盘路径:', folderPaths)

    // 检查所有路径下的文件
    const results: Record<string, { hasFiles: boolean, fileCount: number, files: any[], folderPath: string }> = {}
    
    for (const folder of folderPaths) {
      console.log(`🔍 检查文件夹: ${folder.type} - ${folder.path}`)
      
      const { data: files, error: listError } = await supabase.storage
        .from('documents')
        .list(folder.path, {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' }
        })

      if (listError) {
        console.error(`❌ 查询文件夹 ${folder.type} 失败:`, listError)
      } else {
        console.log(`📁 文件夹 ${folder.type} 返回文件:`, files?.map(f => f.name) || [])
      }

      // 过滤出实际文件（排除 info.md 和隐藏文件）
      const actualFiles = files?.filter(f => 
        f.name !== 'info.md' &&
        f.name !== '.emptyFolderPlaceholder' && 
        !f.name.startsWith('.')
      ) || []

      console.log(`📋 ${folder.displayPath}:`, {
        总文件数: files?.length || 0,
        所有文件: files?.map(f => f.name) || [],
        实际文件数: actualFiles.length,
        实际文件: actualFiles.map(f => f.name)
      })

      results[folder.type] = {
        hasFiles: actualFiles.length > 0,
        fileCount: actualFiles.length,
        files: actualFiles.map(f => ({
          name: f.name,
          size: f.metadata?.size || 0,
          createdAt: f.created_at,
          path: `${folder.path}/${f.name}`
        })),
        folderPath: folder.displayPath
      }

      console.log(`${folder.displayPath}: ${actualFiles.length} 个文件`)
    }

    // 如果只检查一个类型，返回简化格式
    if (paymentType && results[paymentType]) {
      const result = results[paymentType]
      return NextResponse.json({
        success: true,
        hasFiles: result.hasFiles,
        fileCount: result.fileCount,
        files: result.files,
        folderPath: result.folderPath
      })
    }

    // 否则返回所有类型的结果
    return NextResponse.json({
      success: true,
      results
    })

  } catch (error) {
    console.error('检查收款凭证失败:', error)
    return NextResponse.json(
      { error: '检查失败', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    )
  }
}
