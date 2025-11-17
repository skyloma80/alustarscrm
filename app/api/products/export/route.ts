import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import * as XLSX from 'xlsx';

/**
 * 导出产品数据到Excel
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const projectId = searchParams.get('project_id');

    const supabase = await createClient();
    
    // 构建查询
    let query = supabase
      .from('products')
      .select(`
        *,
        product_categories(name),
        suppliers(name)
      `)
      .order('created_at', { ascending: false });

    // 如果指定了项目，只导出该项目的产品（使用products_projects关联表）
    if (projectId) {
      // 首先查询该项目关联的所有产品ID
      const { data: projectProducts } = await supabase
        .from('products_projects')
        .select('product_id')
        .eq('project_id', projectId);
      
      if (projectProducts && projectProducts.length > 0) {
        const productIds = projectProducts.map((pp: any) => pp.product_id);
        query = query.in('id', productIds);
      } else {
        // 如果项目没有关联的产品，限制为0条记录
        query = query.limit(0);
      }
    }

    const { data: products, error } = await query;

    if (error) {
      console.error('Error fetching products:', error);
      return NextResponse.json(
        { error: 'Failed to fetch products' },
        { status: 500 }
      );
    }

    // 转换数据为Excel格式
    const excelData = products.map(product => ({
      'SKU': product.sku,
      'Part Number': product.part_number || '',
      'Product Name': product.name,
      'Product Name (CN)': product.name_cn || '',
      'Description': product.description || '',
      'Category': product.product_categories?.name || '',
      'Supplier': product.suppliers?.name || '',
      'Unit': product.unit,
      'MOQ': product.moq || '',
      'Price (With Tax)': product.price_with_tax || '',
      'Price (Without Tax)': product.price_without_tax || '',
      'Tax Refund Rate (%)': product.tax_refund_rate || '',
      'Currency': product.currency || 'USD',
      'Weight (kg)': product.weight || '',
      'Volume (m³)': product.volume || '',
      'HS Code': product.hs_code || '',
      'Status': product.status,
      'Tags': product.tags ? product.tags.join(', ') : '',
      'Notes': product.notes || '',
    }));

    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(excelData);

    // 设置列宽
    const columnWidths = [
      { wch: 15 }, // SKU
      { wch: 15 }, // Part Number
      { wch: 30 }, // Product Name
      { wch: 30 }, // Product Name (CN)
      { wch: 40 }, // Description
      { wch: 15 }, // Category
      { wch: 20 }, // Supplier
      { wch: 10 }, // Unit
      { wch: 10 }, // MOQ
      { wch: 15 }, // Price (With Tax)
      { wch: 18 }, // Price (Without Tax)
      { wch: 18 }, // Tax Refund Rate
      { wch: 10 }, // Currency
      { wch: 12 }, // Weight
      { wch: 12 }, // Volume
      { wch: 15 }, // HS Code
      { wch: 10 }, // Status
      { wch: 20 }, // Tags
      { wch: 40 }, // Notes
    ];
    worksheet['!cols'] = columnWidths;

    // 添加工作表到工作簿
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');

    // 生成Excel文件
    const excelBuffer = XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx' 
    });

    // 设置文件名
    const fileName = projectId 
      ? `products_project_${projectId}_${new Date().toISOString().split('T')[0]}.xlsx`
      : `products_${new Date().toISOString().split('T')[0]}.xlsx`;

    // 返回Excel文件
    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });

  } catch (error) {
    console.error('Error exporting products:', error);
    return NextResponse.json(
      { error: 'Failed to export products' },
      { status: 500 }
    );
  }
}
