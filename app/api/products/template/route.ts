import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

/**
 * 下载产品导入Excel模板
 */
export async function GET() {
  try {
    // 创建模板数据
    const templateData = [
      {
        'SKU': 'SAMPLE-001',
        'Part Number': 'PN-001',
        'Product Name': 'Sample Product',
        'Product Name (CN)': '示例产品',
        'Description': 'This is a sample product description',
        'Category': '',
        'Supplier': '',
        'Unit': 'pcs',
        'MOQ': '100',
        'Price (With Tax)': '100.00',
        'Price (Without Tax)': '88.50',
        'Tax Refund Rate (%)': '13',
        'Currency': 'USD',
        'Weight (kg)': '1.5',
        'Volume (m³)': '0.01',
        'HS Code': '8471.30.00',
        'Status': 'Active',
        'Tags': 'electronics, sample',
        'Notes': 'Sample notes',
      },
      {
        'SKU': '',
        'Part Number': 'PN-002',
        'Product Name': 'Another Sample',
        'Product Name (CN)': '另一个示例',
        'Description': 'Another sample product',
        'Category': '',
        'Supplier': '',
        'Unit': 'pcs',
        'MOQ': '50',
        'Price (With Tax)': '200.00',
        'Price (Without Tax)': '177.00',
        'Tax Refund Rate (%)': '13',
        'Currency': 'USD',
        'Weight (kg)': '2.0',
        'Volume (m³)': '0.02',
        'HS Code': '8471.30.00',
        'Status': 'Active',
        'Tags': 'electronics',
        'Notes': '',
      },
    ];

    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(templateData);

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
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Product Template');

    // 添加说明工作表
    const instructionsData = [
      { '字段名': 'SKU', '是否必填': '否（留空自动生成）', '说明': '产品唯一标识。留空时系统自动生成格式为 PRD-YYYY-XXXX' },
      { '字段名': 'Part Number', '是否必填': '否', '说明': '零件号/型号' },
      { '字段名': 'Product Name', '是否必填': '是', '说明': '产品英文名称' },
      { '字段名': 'Product Name (CN)', '是否必填': '否', '说明': '产品中文名称' },
      { '字段名': 'Description', '是否必填': '否', '说明': '产品描述' },
      { '字段名': 'Category', '是否必填': '否', '说明': '产品分类' },
      { '字段名': 'Supplier', '是否必填': '否', '说明': '供应商名称' },
      { '字段名': 'Unit', '是否必填': '否', '说明': '计量单位，如: pcs, kg, m 等' },
      { '字段名': 'MOQ', '是否必填': '否', '说明': '最小起订量' },
      { '字段名': 'Price (With Tax)', '是否必填': '否', '说明': '含税价格' },
      { '字段名': 'Price (Without Tax)', '是否必填': '否', '说明': '不含税价格' },
      { '字段名': 'Tax Refund Rate (%)', '是否必填': '否', '说明': '出口退税率，如: 13' },
      { '字段名': 'Currency', '是否必填': '否', '说明': '货币代码，如: USD, EUR, CNY' },
      { '字段名': 'Weight (kg)', '是否必填': '否', '说明': '重量（千克）' },
      { '字段名': 'Volume (m³)', '是否必填': '否', '说明': '体积（立方米）' },
      { '字段名': 'HS Code', '是否必填': '否', '说明': '海关编码' },
      { '字段名': 'Status', '是否必填': '否', '说明': '状态：Active 或 Inactive' },
      { '字段名': 'Tags', '是否必填': '否', '说明': '标签，多个标签用逗号分隔' },
      { '字段名': 'Notes', '是否必填': '否', '说明': '备注信息' },
    ];

    const instructionsSheet = XLSX.utils.json_to_sheet(instructionsData);
    instructionsSheet['!cols'] = [
      { wch: 25 },
      { wch: 12 },
      { wch: 50 },
    ];
    XLSX.utils.book_append_sheet(workbook, instructionsSheet, 'Instructions');

    // 生成Excel文件
    const excelBuffer = XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
    });

    const fileName = `product_import_template.xlsx`;

    // 返回Excel文件
    return new NextResponse(excelBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    console.error('Error generating template:', error);
    return NextResponse.json(
      { error: 'Failed to generate template' },
      { status: 500 }
    );
  }
}
