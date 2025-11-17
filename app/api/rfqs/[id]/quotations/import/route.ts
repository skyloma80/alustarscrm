import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import * as XLSX from 'xlsx';

// POST /api/rfqs/[id]/quotations/import - Import quotation from Excel
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const supplierId = formData.get('supplier_id') as string;
    
    if (!file || !supplierId) {
      return NextResponse.json(
        { error: '文件和供应商ID是必需的' },
        { status: 400 }
      );
    }

    // Read Excel file
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const data: any[] = XLSX.utils.sheet_to_json(firstSheet);

    if (!data || data.length === 0) {
      return NextResponse.json(
        { error: 'Excel文件为空或格式不正确' },
        { status: 400 }
      );
    }

    // Parse Excel data to quotation format
    // Expected columns: 产品名称/Product Name, SKU, 数量/Quantity, 单位/Unit, 单价/Unit Price, 备注/Notes
    const items = data.map((row) => {
      const productName = row['产品名称'] || row['Product Name'] || row['product_name'] || '';
      const sku = row['SKU'] || row['sku'] || '';
      const quantity = parseFloat(row['数量'] || row['Quantity'] || row['quantity'] || 0);
      const unit = row['单位'] || row['Unit'] || row['unit'] || 'PCS';
      const unitPrice = parseFloat(row['单价'] || row['Unit Price'] || row['unit_price'] || 0);
      const notes = row['备注'] || row['Notes'] || row['notes'] || '';

      return {
        product_name: productName,
        sku,
        quantity,
        unit,
        unit_price: unitPrice,
        total_price: quantity * unitPrice,
        notes,
      };
    });

    // Extract general info from first row or specific cells
    const firstRow = data[0] || {};
    const currency = firstRow['货币'] || firstRow['Currency'] || 'USD';
    const leadTimeDays = parseInt(firstRow['交期'] || firstRow['Lead Time'] || '0') || undefined;
    const paymentTerms = firstRow['付款条款'] || firstRow['Payment Terms'] || '';
    const shippingTerms = firstRow['运输条款'] || firstRow['Shipping Terms'] || '';
    const notes = firstRow['备注说明'] || firstRow['Notes'] || '';

    const quotation = {
      items,
      currency,
      lead_time_days: leadTimeDays,
      payment_terms: paymentTerms,
      shipping_terms: shippingTerms,
      notes,
    };

    return NextResponse.json(quotation);
  } catch (error: any) {
    console.error('Error importing Excel:', error);
    return NextResponse.json(
      { error: error.message || '导入失败' },
      { status: 500 }
    );
  }
}
