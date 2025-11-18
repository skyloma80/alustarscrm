import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

/**
 * GET /api/projects/[id]/cost-budget
 * 
 * 获取项目的默认费用预算
 * 如果不存在，返回404，前端可以创建新的预算
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectNumber } = await params
    const supabase = await createClient()

    // 先尝试通过ID查询，如果失败再通过project_number查询
    let project = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectNumber)
      .single()

    // 如果通过ID查询失败，尝试通过project_number查询
    if (project.error) {
      project = await supabase
        .from("projects")
        .select("id")
        .eq("project_number", projectNumber)
        .single()
    }

    if (project.error || !project.data) {
      return NextResponse.json(
        { error: "项目不存在", details: project.error?.message },
        { status: 404 }
      )
    }

    const projectId = project.data.id

    // 获取项目的默认费用预算（或最新版本）
    const { data: budget, error: budgetError } = await supabase
      .from("cost_budgets")
      .select("*")
      .eq("project_id", projectId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle()

    if (budgetError) {
      console.error("获取费用预算失败:", budgetError)
      return NextResponse.json(
        { error: "获取费用预算失败", details: budgetError.message },
        { status: 500 }
      )
    }

    // 如果没有预算，返回空
    if (!budget) {
      return NextResponse.json(
        { budget: null, items: [], message: "该项目暂无费用预算" },
        { status: 404 }
      )
    }

    // 获取预算明细项
    const { data: items, error: itemsError } = await supabase
      .from("cost_budget_items")
      .select("*")
      .eq("budget_id", budget.id)
      .order("item_code")

    if (itemsError) {
      console.error("获取费用明细失败:", itemsError)
      return NextResponse.json(
        { error: "获取费用明细失败", details: itemsError.message },
        { status: 500 }
      )
    }

    console.log('📊 查询到的cost_budget_items总数:', items?.length || 0)
    console.log('📊 产品成本记录（category=PRODUCT_COST）:', 
      items?.filter(item => item.category === 'PRODUCT_COST').length || 0)

    // 🆕 重构后的业务逻辑：每个产品是独立的成本项，直接标记即可
    const enhancedItems = items.map(item => {
      // 判断是否为产品成本：category为PRODUCT_COST
      const isProductCost = item.category === 'PRODUCT_COST'
      
      return {
        ...item,
        is_product_cost: isProductCost,
      }
    })

    const productCostItems = enhancedItems.filter(item => item.is_product_cost)
    const totalProductCost = productCostItems.reduce((sum, item) => sum + (item.confirmed_amount || 0), 0)
    
    console.log('✅ 最终标记为is_product_cost的记录数:', productCostItems.length)
    console.log('✅ 产品成本总额:', totalProductCost)

    return NextResponse.json({
      budget: {
        ...budget,
        product_cost: totalProductCost,
      },
      items: enhancedItems,
      product_cost_count: productCostItems.length,
    })

  } catch (error) {
    console.error("获取费用预算失败:", error)
    return NextResponse.json(
      { error: "获取费用预算失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}

/**
 * POST /api/projects/[id]/cost-budget
 * 
 * 创建项目的费用预算
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectNumber } = await params
    const supabase = await createClient()
    const body = await request.json()

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    // 先尝试通过ID查询，如果失败再通过project_number查询
    let project = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectNumber)
      .single()

    // 如果通过ID查询失败，尝试通过project_number查询
    if (project.error) {
      project = await supabase
        .from("projects")
        .select("id")
        .eq("project_number", projectNumber)
        .single()
    }

    if (project.error || !project.data) {
      return NextResponse.json(
        { error: "项目不存在", details: project.error?.message },
        { status: 404 }
      )
    }

    const projectId = project.data.id

    // 获取当前最大版本号
    const { data: existingBudgets } = await supabase
      .from("cost_budgets")
      .select("version")
      .eq("project_id", projectId)
      .order("version", { ascending: false })
      .limit(1)

    const nextVersion = existingBudgets && existingBudgets.length > 0
      ? (existingBudgets[0].version || 0) + 1
      : 1

    // 创建费用预算
    const { data: newBudget, error: createError } = await supabase
      .from("cost_budgets")
      .insert({
        project_id: projectId,
        version: nextVersion,
        status: body.status || 'DRAFT',
        incoterm: body.incoterm || 'FOB',
        port_of_loading: body.port_of_loading || null,
        port_of_discharge: body.port_of_discharge || null,
        shipping_method: body.shipping_method || 'SEA',
        container_type: body.container_type || '40HQ',
        total_weight: body.total_weight || 0,
        total_volume: body.total_volume || 0,
        total_value: body.total_value || 0,
        currency: body.currency || 'USD',
        exchange_rate: body.exchange_rate || 7.2,
        created_by: user.id,
      })
      .select()
      .single()

    if (createError) {
      console.error("创建费用预算失败:", createError)
      return NextResponse.json(
        { error: "创建费用预算失败", details: createError.message },
        { status: 500 }
      )
    }

    // 获取适用的费用项（根据贸易条款）
    const incoterm = body.incoterm || 'FOB'
    
    // 导入费用项配置
    const { getCostItemsByIncoterm, getCostItemDefinition } = await import("@/lib/config/incoterm-cost-items")
    const applicableItems = getCostItemsByIncoterm(incoterm)

    // 创建费用明细项
    const budgetItems = applicableItems.map(code => {
      const definition = getCostItemDefinition(code)
      return {
        budget_id: newBudget.id,
        cost_item_id: null, // 暂时不关联费用项表
        item_name: definition?.name_cn || code,
        item_code: code,
        category: definition?.category || 'PRODUCTION',
        quantity: 1,
        unit: definition?.unit || '项',
        currency: 'CNY',
        amount: 0,
        amount_cny: 0,
        source: code === 'PRODUCT_COST' ? 'AUTO' : 'MANUAL',
        status: code === 'PRODUCT_COST' ? 'CONFIRMED' : 'ESTIMATED',
      }
    })

    const { error: itemsError } = await supabase
      .from("cost_budget_items")
      .insert(budgetItems)

    if (itemsError) {
      console.error("创建费用明细失败:", itemsError)
      // 回滚：删除刚创建的预算
      await supabase
        .from("cost_budgets")
        .delete()
        .eq("id", newBudget.id)
      
      return NextResponse.json(
        { error: "创建费用明细失败", details: itemsError.message },
        { status: 500 }
      )
    }

    // 🆕 自动从采购订单同步产品成本数据
    try {
      console.log('🔄 开始自动同步产品成本数据...')
      
      // 获取项目的采购订单
      const { data: purchaseOrders } = await supabase
        .from("purchase_orders")
        .select(`
          id,
          po_number,
          supplier_id,
          suppliers(name),
          status
        `)
        .eq("project_id", projectId)
        .in("status", ["DRAFT", "CONFIRMED", "PARTIALLY_RECEIVED"])

      if (purchaseOrders && purchaseOrders.length > 0) {
        console.log(`📦 找到 ${purchaseOrders.length} 个采购订单`)

        // 获取所有订单的明细项
        const { data: orderItems } = await supabase
          .from("purchase_order_items")
          .select(`
            *,
            products:product_id(name, name_cn, sku, part_number)
          `)
          .in("po_id", purchaseOrders.map(po => po.id))

        if (orderItems && orderItems.length > 0) {
          console.log(`📋 找到 ${orderItems.length} 个产品明细`)

          // 为每个产品创建成本项
          const productCostItems = orderItems.map(item => {
            const po = purchaseOrders.find(p => p.id === item.po_id)
            const product = item.products
            const supplier = Array.isArray(po?.suppliers) ? po?.suppliers[0] : po?.suppliers
            
            return {
              budget_id: newBudget.id,
              is_product_cost: true,
              product_id: item.product_id,
              product_name: product?.name_cn || product?.name || item.product_name || '-',
              supplier_name: (supplier as any)?.name || '-',
              sku: product?.sku,
              part_number: product?.part_number,
              quantity: item.quantity,
              unit_price: item.unit_price,
              estimated_amount: item.quantity * item.unit_price,
              confirmed_amount: item.quantity * item.unit_price,
              currency: item.currency || 'CNY',
              unit: item.unit || 'pcs',
              category: 'PRODUCT_COST',
              source: 'AUTO',
              status: 'CONFIRMED',
              metadata: {
                po_id: item.po_id,
                po_number: po?.po_number,
                supplier_id: po?.supplier_id,
              }
            }
          })

          // 批量插入产品成本项
          const { error: productCostError } = await supabase
            .from("cost_budget_items")
            .insert(productCostItems)

          if (productCostError) {
            console.error('⚠️ 同步产品成本失败:', productCostError)
          } else {
            console.log(`✅ 成功同步 ${productCostItems.length} 个产品成本项`)
          }
        } else {
          console.log('⚠️ 采购订单中没有产品明细')
        }
      } else {
        console.log('💡 暂无采购订单，产品成本表为空')
      }
    } catch (syncError) {
      // 同步失败不影响预算创建
      console.error('⚠️ 自动同步产品成本时出错:', syncError)
    }

    return NextResponse.json({
      budget: newBudget,
      message: `成功创建费用预算 v${nextVersion}，包含 ${budgetItems.length} 个费用项，已自动同步产品成本`
    }, { status: 201 })

  } catch (error) {
    console.error("创建费用预算失败:", error)
    return NextResponse.json(
      { 
        error: "创建费用预算失败", 
        details: error instanceof Error ? error.message : "未知错误",
        stack: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/projects/[id]/cost-budget
 * 
 * 更新项目的费用预算
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: projectNumber } = await params
    const supabase = await createClient()
    const body = await request.json()

    // 获取当前用户
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json(
        { error: "未授权" },
        { status: 401 }
      )
    }

    if (!body.budget_id) {
      return NextResponse.json(
        { error: "缺少预算ID" },
        { status: 400 }
      )
    }

    // 先尝试通过ID查询，如果失败再通过project_number查询
    let project = await supabase
      .from("projects")
      .select("id")
      .eq("id", projectNumber)
      .single()

    // 如果通过ID查询失败，尝试通过project_number查询
    if (project.error) {
      project = await supabase
        .from("projects")
        .select("id")
        .eq("project_number", projectNumber)
        .single()
    }

    if (project.error || !project.data) {
      return NextResponse.json(
        { error: "项目不存在", details: project.error?.message },
        { status: 404 }
      )
    }

    const projectId = project.data.id

    // 更新费用预算
    const { data: updatedBudget, error: updateError } = await supabase
      .from("cost_budgets")
      .update({
        incoterm: body.incoterm,
        port_of_loading: body.port_of_loading,
        port_of_discharge: body.port_of_discharge,
        shipping_method: body.shipping_method,
        container_type: body.container_type,
        total_weight: body.total_weight,
        total_volume: body.total_volume,
        total_value: body.total_value,
        exchange_rate: body.exchange_rate,
      })
      .eq("id", body.budget_id)
      .eq("project_id", projectId)
      .select()
      .single()

    if (updateError) {
      console.error("更新费用预算失败:", updateError)
      return NextResponse.json(
        { error: "更新费用预算失败", details: updateError.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      budget: updatedBudget,
      message: "费用预算更新成功"
    })

  } catch (error) {
    console.error("更新费用预算失败:", error)
    return NextResponse.json(
      { error: "更新费用预算失败", details: error instanceof Error ? error.message : "未知错误" },
      { status: 500 }
    )
  }
}
