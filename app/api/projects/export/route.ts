import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import * as XLSX from 'xlsx';

/**
 * 导出项目数据到Excel（包含项目产品）
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // 获取所有项目
    const { data: projects, error: projectsError } = await supabase
      .from('projects')
      .select(`
        *,
        customers(name, customer_number)
      `)
      .order('created_at', { ascending: false });

    if (projectsError) {
      console.error('Error fetching projects:', projectsError);
      return NextResponse.json(
        { error: 'Failed to fetch projects' },
        { status: 500 }
      );
    }

    // 创建工作簿
    const workbook = XLSX.utils.book_new();

    // 1. 项目基本信息工作表
    const projectsData = projects.map(project => ({
      'Project Number': project.project_number,
      'Project Name': project.name,
      'Customer': project.customers?.name || '',
      'Customer Number': project.customers?.customer_number || '',
      'Status': project.status || '',
      'Stage': project.stage || '',
      'Probability (%)': project.probability || '',
      'Expected Close Date': project.expected_close_date || '',
      'Estimated Value': project.estimated_value || '',
      'Currency': project.currency || 'USD',
      'Notes': project.notes || '',
      'Created At': project.created_at,
    }));

    const projectsSheet = XLSX.utils.json_to_sheet(projectsData);
    projectsSheet['!cols'] = [
      { wch: 20 }, // Project Number
      { wch: 30 }, // Project Name
      { wch: 25 }, // Customer
      { wch: 20 }, // Customer Number
      { wch: 15 }, // Status
      { wch: 15 }, // Stage
      { wch: 15 }, // Probability
      { wch: 20 }, // Expected Close Date
      { wch: 15 }, // Estimated Value
      { wch: 12 }, // Currency
      { wch: 40 }, // Notes
      { wch: 20 }, // Created At
    ];
    XLSX.utils.book_append_sheet(workbook, projectsSheet, 'Projects');

    // 2. 项目产品工作表（包含所有项目的产品）
    const allProductsData: any[] = [];
    
    for (const project of projects) {
      // 获取项目关联的产品
      const { data: productLinks } = await supabase
        .from('products_projects')
        .select('product_id')
        .eq('project_id', project.id);

      if (productLinks && productLinks.length > 0) {
        const productIds = productLinks.map(link => link.product_id);
        
        const { data: products } = await supabase
          .from('products')
          .select(`
            *,
            product_categories(name),
            suppliers(name)
          `)
          .in('id', productIds);

        if (products) {
          products.forEach(product => {
            allProductsData.push({
              'Project Number': project.project_number,
              'Project Name': project.name,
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
            });
          });
        }
      }
    }

    // 添加产品工作表
    if (allProductsData.length > 0) {
      const productsSheet = XLSX.utils.json_to_sheet(allProductsData);
      productsSheet['!cols'] = [
        { wch: 20 }, // Project Number
        { wch: 30 }, // Project Name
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
      ];
      XLSX.utils.book_append_sheet(workbook, productsSheet, 'Project Products');
    }

    // 生成Excel文件
    const excelBuffer = XLSX.write(workbook, { 
      type: 'buffer', 
      bookType: 'xlsx' 
    });

    const fileName = `projects_export_${new Date().toISOString().split('T')[0]}.xlsx`;

    // 返回Excel文件
    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });

  } catch (error) {
    console.error('Error exporting projects:', error);
    return NextResponse.json(
      { error: 'Failed to export projects' },
      { status: 500 }
    );
  }
}
