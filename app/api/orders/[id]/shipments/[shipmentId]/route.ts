import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// PUT /api/orders/[id]/shipments/[shipmentId] - 更新发货批次
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shipmentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { shipmentId } = await params
    const body = await request.json()

    const updateData: any = { updated_at: new Date().toISOString() }
    
    const allowedFields = [
      'items', 'shipping_method', 'carrier', 'tracking_number',
      'actual_shipping_date', 'estimated_delivery_date', 'actual_delivery_date',
      'shipment_status', 'notes'
    ]

    allowedFields.forEach(field => {
      if (body[field] !== undefined) {
        updateData[field] = body[field]
      }
    })

    const { data: shipment, error } = await supabase
      .from('shipments')
      .update(updateData)
      .eq('id', shipmentId)
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, shipment })
  } catch (error) {
    console.error('更新发货批次失败:', error)
    return NextResponse.json({ error: '更新失败' }, { status: 500 })
  }
}

// DELETE /api/orders/[id]/shipments/[shipmentId] - 删除发货批次
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shipmentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { shipmentId } = await params

    const { data: shipment } = await supabase
      .from('shipments')
      .select('shipment_status')
      .eq('id', shipmentId)
      .single()

    if (shipment && ['shipped', 'delivered'].includes(shipment.shipment_status)) {
      return NextResponse.json({ error: '已发货或已送达的批次不能删除' }, { status: 400 })
    }

    const { error } = await supabase
      .from('shipments')
      .delete()
      .eq('id', shipmentId)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('删除发货批次失败:', error)
    return NextResponse.json({ error: '删除失败' }, { status: 500 })
  }
}
