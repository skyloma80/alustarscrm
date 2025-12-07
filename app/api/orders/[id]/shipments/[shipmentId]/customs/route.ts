import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/orders/[id]/shipments/[shipmentId]/customs - 获取报关记录
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shipmentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { shipmentId } = await params

    const { data: customs, error } = await supabase
      .from('customs_clearance')
      .select('*')
      .eq('shipment_id', shipmentId)
      .maybeSingle()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ customs })
  } catch (error) {
    console.error('获取报关记录失败:', error)
    return NextResponse.json({ error: '获取失败' }, { status: 500 })
  }
}

// POST /api/orders/[id]/shipments/[shipmentId]/customs - 创建/更新报关记录
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shipmentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { shipmentId } = await params
    const body = await request.json()

    const {
      customs_declaration_number,
      customs_date,
      customs_office,
      customs_broker,
      commercial_invoice_number,
      status,
      documents,
      notes
    } = body

    const { data: { user } } = await supabase.auth.getUser()

    // 检查是否已存在报关记录
    const { data: existing } = await supabase
      .from('customs_clearance')
      .select('id, submitted_at, cleared_at')
      .eq('shipment_id', shipmentId)
      .maybeSingle()

    let customs
    let error

    if (existing) {
      // 更新
      const updateData: any = {}
      const allowedFields = [
        'customs_declaration_number', 'customs_date', 'customs_office', 'customs_broker',
        'commercial_invoice_number', 'status', 'documents', 'notes'
      ]
      
      allowedFields.forEach(field => {
        if (body[field] !== undefined) {
          updateData[field] = body[field]
        }
      })

      // 设置状态时间
      if (status === 'submitted' && !existing.submitted_at) {
        updateData.submitted_at = new Date().toISOString()
      } else if (status === 'cleared' && !existing.cleared_at) {
        updateData.cleared_at = new Date().toISOString()
      }

      const result = await supabase
        .from('customs_clearance')
        .update(updateData)
        .eq('id', existing.id)
        .select()
        .single()

      customs = result.data
      error = result.error
    } else {
      // 创建
      const insertData: any = {
        shipment_id: shipmentId,
        customs_declaration_number,
        customs_date,
        customs_office,
        customs_broker,
        commercial_invoice_number,
        status: status || 'preparing',
        documents,
        notes,
        created_by: user?.id
      }

      if (status === 'submitted') {
        insertData.submitted_at = new Date().toISOString()
      }

      const result = await supabase
        .from('customs_clearance')
        .insert(insertData)
        .select()
        .single()

      customs = result.data
      error = result.error
    }

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, customs })
  } catch (error) {
    console.error('保存报关记录失败:', error)
    return NextResponse.json({ error: '保存失败' }, { status: 500 })
  }
}
