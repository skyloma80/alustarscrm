import { createClient } from '@/lib/supabase/server'
import { NextRequest, NextResponse } from 'next/server'

// GET /api/orders/[id]/shipments/[shipmentId] - 获取批次详情
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; shipmentId: string }> }
) {
  try {
    const supabase = await createClient()
    const { shipmentId } = await params

    const { data: shipment, error } = await supabase
      .from('shipments')
      .select('*')
      .eq('id', shipmentId)
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // 获取报关记录
    const { data: customs } = await supabase
      .from('customs_clearance')
      .select('*')
      .eq('shipment_id', shipmentId)
      .maybeSingle()

    // 获取商业发票
    const { data: invoice } = await supabase
      .from('invoices')
      .select('*')
      .eq('shipment_id', shipmentId)
      .eq('invoice_type', 'commercial')
      .maybeSingle()

    return NextResponse.json({ 
      shipment,
      customs,
      invoice
    })
  } catch (error) {
    console.error('获取批次详情失败:', error)
    return NextResponse.json({ error: '获取失败' }, { status: 500 })
  }
}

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
      'items', 'transport_mode', 'shipment_date', 'estimated_delivery_date', 'actual_delivery_date',
      'carrier', 'vessel_name', 'voyage_number', 'container_number', 'container_type', 'seal_number',
      'flight_number', 'awb_number',
      'port_of_loading', 'port_of_discharge',
      'bl_number', 'bl_type', 'bl_date',
      'freight_forwarder', 'booking_number',
      'etd', 'atd', 'eta', 'ata',
      'status', 'tracking_url', 'loading_photos', 'notes'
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
