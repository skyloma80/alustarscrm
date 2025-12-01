import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

/**
 * 生成供应商导入Excel模板
 */
export async function GET() {
  try {
    // 示例数据
    const templateData = [
      {
        'Supplier Number': '',
        'Name': 'ABC Manufacturing Co., Ltd.',
        'Short Name': 'ABC Mfg',
        'Name (CN)': 'ABC制造有限公司',
        'Type': 'Manufacturer',
        'Industry': 'Electronics',
        'Country': 'China',
        'City': 'Shenzhen',
        'Address': '123 Industry Road, Nanshan District',
        'Website': 'https://www.abc-mfg.com',
        'Tax ID': 'CN123456789',
        'Business Registration No': '91440300123456789X',
        'Rating': 4,
        'Payment Term': 'T/T',
        'Currency': 'CNY',
        'Email': 'sales@abc-mfg.com',
        'Phone': '+86-755-12345678',
        'Tags': 'Electronics, PCB, Components',
        'Is Active': 'Yes',
        'Notes': 'Reliable supplier with good quality',
      },
      {
        'Supplier Number': 'SUP-1001',
        'Name': 'XYZ Electronics Ltd.',
        'Short Name': 'XYZ',
        'Name (CN)': 'XYZ电子',
        'Type': 'Trader',
        'Industry': 'General Trading',
        'Country': 'China',
        'City': 'Guangzhou',
        'Address': '456 Trade Center, Tianhe District',
        'Website': 'https://www.xyz-trade.com',
        'Tax ID': 'CN987654321',
        'Business Registration No': '91440100987654321Y',
        'Rating': 5,
        'Payment Term': 'L/C',
        'Currency': 'CNY',
        'Email': 'info@xyz-trade.com',
        'Phone': '+86-20-87654321',
        'Tags': 'Trading, Import/Export',
        'Is Active': 'Yes',
        'Notes': 'Good trading partner',
      },
    ];

    // 创建工作簿
    const workbook = XLSX.utils.book_new();

    // 创建数据工作表
    const dataWorksheet = XLSX.utils.json_to_sheet(templateData);
    XLSX.utils.book_append_sheet(workbook, dataWorksheet, 'Suppliers');

    // 设置列宽
    dataWorksheet['!cols'] = [
      { wch: 18 }, // Supplier Number
      { wch: 30 }, // Name
      { wch: 25 }, // Short Name
      { wch: 30 }, // Name (CN)
      { wch: 15 }, // Type
      { wch: 20 }, // Industry
      { wch: 15 }, // Country
      { wch: 15 }, // City
      { wch: 40 }, // Address
      { wch: 25 }, // Website
      { wch: 20 }, // Tax ID
      { wch: 25 }, // Business Registration No
      { wch: 10 }, // Rating
      { wch: 15 }, // Payment Term
      { wch: 12 }, // Currency
      { wch: 30 }, // Email
      { wch: 18 }, // Phone
      { wch: 30 }, // Tags
      { wch: 12 }, // Is Active
      { wch: 50 }, // Notes
    ];

    // 创建联系人工作表
    const contactsTemplateData = [
      {
        'Supplier Number': 'SUP-1000',
        'Contact Name': 'Wang Wei',
        'Position': 'Sales Manager',
        'Department': 'International Sales',
        'Email': 'wang.wei@abc-mfg.com',
        'Phone': '+86-755-12345678',
        'Mobile': '+86-138-1234-5678',
        'WeChat': 'wangwei888',
        'WhatsApp': '+86-138-1234-5678',
        'Is Primary': 'Yes',
        'Notes': 'Main contact for orders',
      },
      {
        'Supplier Number': 'SUP-1001',
        'Contact Name': 'Li Ming',
        'Position': 'General Manager',
        'Department': 'Management',
        'Email': 'li.ming@xyz.com',
        'Phone': '+86-755-87654321',
        'Mobile': '',
        'WeChat': '',
        'WhatsApp': '',
        'Is Primary': 'Yes',
        'Notes': '',
      },
    ];

    const contactsWorksheet = XLSX.utils.json_to_sheet(contactsTemplateData);
    contactsWorksheet['!cols'] = [
      { wch: 18 }, // Supplier Number
      { wch: 25 }, // Contact Name
      { wch: 20 }, // Position
      { wch: 20 }, // Department
      { wch: 30 }, // Email
      { wch: 18 }, // Phone
      { wch: 18 }, // Mobile
      { wch: 18 }, // WeChat
      { wch: 18 }, // WhatsApp
      { wch: 12 }, // Is Primary
      { wch: 50 }, // Notes
    ];
    XLSX.utils.book_append_sheet(workbook, contactsWorksheet, 'Contacts');

    // 创建说明工作表
    const instructionsData = [
      { Sheet: 'Suppliers', Field: 'Supplier Number', Required: 'Optional', Description: '供应商编号（留空自动生成，如: SUP-1000）', Example: 'SUP-1000' },
      { Sheet: 'Suppliers', Field: 'Name', Required: 'Yes', Description: '供应商名称（英文全称）', Example: 'ABC Manufacturing Co., Ltd.' },
      { Sheet: 'Suppliers', Field: 'Short Name', Required: 'No', Description: '公司简称（用于日常沟通）', Example: 'ABC Mfg' },
      { Sheet: 'Suppliers', Field: 'Name (CN)', Required: 'No', Description: '供应商名称（中文）', Example: 'ABC制造有限公司' },
      { Sheet: 'Suppliers', Field: 'Type', Required: 'No', Description: '供应商类型：Manufacturer(制造商)、Trader(贸易商)、Agent(代理商)', Example: 'Manufacturer' },
      { Sheet: 'Suppliers', Field: 'Industry', Required: 'No', Description: '行业', Example: 'Electronics' },
      { Sheet: 'Suppliers', Field: 'Country', Required: 'Yes', Description: '国家', Example: 'China' },
      { Sheet: 'Suppliers', Field: 'City', Required: 'No', Description: '城市', Example: 'Shenzhen' },
      { Sheet: 'Suppliers', Field: 'Address', Required: 'No', Description: '地址', Example: '123 Industry Road' },
      { Sheet: 'Suppliers', Field: 'Website', Required: 'No', Description: '网站', Example: 'https://www.abc-mfg.com' },
      { Sheet: 'Suppliers', Field: 'Tax ID', Required: 'No', Description: '税号', Example: 'CN123456789' },
      { Sheet: 'Suppliers', Field: 'Business Registration No', Required: 'No', Description: '商业注册号', Example: '91440300123456789X' },
      { Sheet: 'Suppliers', Field: 'Rating', Required: 'No', Description: '供应商评级（1-5）', Example: '4' },
      { Sheet: 'Suppliers', Field: 'Payment Term', Required: 'No', Description: '付款条款', Example: 'T/T' },
      { Sheet: 'Suppliers', Field: 'Currency', Required: 'No', Description: '货币', Example: 'CNY' },
      { Sheet: 'Suppliers', Field: 'Email', Required: 'No', Description: '邮箱', Example: 'sales@abc-mfg.com' },
      { Sheet: 'Suppliers', Field: 'Phone', Required: 'No', Description: '电话', Example: '+86-755-12345678' },
      { Sheet: 'Suppliers', Field: 'Tags', Required: 'No', Description: '标签（逗号分隔）', Example: 'Electronics, PCB' },
      { Sheet: 'Suppliers', Field: 'Is Active', Required: 'No', Description: '是否活跃：Yes/No', Example: 'Yes' },
      { Sheet: 'Suppliers', Field: 'Notes', Required: 'No', Description: '备注', Example: 'Reliable supplier' },
      { Sheet: 'Contacts', Field: 'Supplier Number', Required: 'Yes', Description: '供应商编号（必须与Suppliers表中一致）', Example: 'SUP-1000' },
      { Sheet: 'Contacts', Field: 'Contact Name', Required: 'Yes', Description: '联系人姓名', Example: 'Wang Wei' },
      { Sheet: 'Contacts', Field: 'Position', Required: 'No', Description: '职位', Example: 'Manager' },
      { Sheet: 'Contacts', Field: 'Department', Required: 'No', Description: '部门', Example: 'Sales' },
      { Sheet: 'Contacts', Field: 'Email', Required: 'Yes', Description: '邮箱', Example: 'wang@abc.com' },
      { Sheet: 'Contacts', Field: 'Phone', Required: 'No', Description: '电话', Example: '+86-755-12345678' },
      { Sheet: 'Contacts', Field: 'Mobile', Required: 'No', Description: '手机', Example: '+86-138-1234-5678' },
      { Sheet: 'Contacts', Field: 'WeChat', Required: 'No', Description: '微信', Example: 'wangwei888' },
      { Sheet: 'Contacts', Field: 'WhatsApp', Required: 'No', Description: 'WhatsApp', Example: '+86-138-1234-5678' },
      { Sheet: 'Contacts', Field: 'Is Primary', Required: 'No', Description: '是否主要联系人（Yes/No）', Example: 'Yes' },
      { Sheet: 'Contacts', Field: 'Notes', Required: 'No', Description: '备注', Example: 'Main contact' },
    ];

    const instructionsWorksheet = XLSX.utils.json_to_sheet(instructionsData);
    XLSX.utils.book_append_sheet(workbook, instructionsWorksheet, 'Instructions');

    // 设置说明工作表列宽
    instructionsWorksheet['!cols'] = [
      { wch: 12 }, // Sheet
      { wch: 25 }, // Field
      { wch: 12 }, // Required
      { wch: 60 }, // Description
      { wch: 30 }, // Example
    ];

    // 生成Excel文件
    const excelBuffer = XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
    });

    // 返回文件
    return new NextResponse(excelBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': 'attachment; filename="supplier_import_template.xlsx"',
      },
    });
  } catch (error: any) {
    console.error('Error generating template:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate template' },
      { status: 500 }
    );
  }
}
