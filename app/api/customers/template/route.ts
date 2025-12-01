import { NextResponse } from 'next/server';
import * as XLSX from 'xlsx';

/**
 * 生成客户导入Excel模板
 */
export async function GET() {
  try {
    // 示例数据
    const templateData = [
      {
        'Customer Number': '',
        'Name': 'ABC Company Ltd.',
        'Short Name': 'ABC',
        'Name (CN)': 'ABC公司',
        'Type': 'Customer',
        'Industry': 'Electronics',
        'Country': 'United States',
        'City': 'New York',
        'Address': '123 Main Street',
        'Website': 'https://www.abc.com',
        'Tax ID': 'US123456789',
        'Rating': 4,
        'Credit Limit': 100000,
        'Payment Term': 'T/T',
        'Currency': 'USD',
        'Email': 'contact@abc.com',
        'Phone': '+1-123-456-7890',
        'Tags': 'VIP, Electronics, US',
        'Source': 'Exhibition',
        'Notes': 'Important customer',
      },
      {
        'Customer Number': 'CUS-1001',
        'Name': 'XYZ International Inc.',
        'Short Name': 'XYZ',
        'Name (CN)': 'XYZ国际',
        'Type': 'Prospect',
        'Industry': 'Manufacturing',
        'Country': 'Germany',
        'City': 'Berlin',
        'Address': '456 Industry Road',
        'Website': 'https://www.xyz-corp.de',
        'Tax ID': 'DE987654321',
        'Rating': 5,
        'Credit Limit': 200000,
        'Payment Term': 'L/C',
        'Currency': 'EUR',
        'Email': 'info@xyz-corp.de',
        'Phone': '+49-30-1234567',
        'Tags': 'Key Account, Manufacturing',
        'Source': 'Referral',
        'Notes': 'Potential key account',
      },
    ];

    // 创建工作簿
    const workbook = XLSX.utils.book_new();

    // 创建数据工作表
    const dataWorksheet = XLSX.utils.json_to_sheet(templateData);
    XLSX.utils.book_append_sheet(workbook, dataWorksheet, 'Customers');

    // 设置列宽
    dataWorksheet['!cols'] = [
      { wch: 18 }, // Customer Number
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
      { wch: 10 }, // Rating
      { wch: 15 }, // Credit Limit
      { wch: 15 }, // Payment Term
      { wch: 12 }, // Currency
      { wch: 30 }, // Email
      { wch: 18 }, // Phone
      { wch: 30 }, // Tags
      { wch: 15 }, // Source
      { wch: 50 }, // Notes
    ];

    // 创建联系人工作表
    const contactsTemplateData = [
      {
        'Customer Number': 'CUS-1000',
        'Contact Name': 'John Smith',
        'Position': 'Purchasing Manager',
        'Department': 'Procurement',
        'Email': 'john.smith@abc.com',
        'Phone': '+1-123-456-7890',
        'Mobile': '+1-987-654-3210',
        'WeChat': 'johnsmith',
        'WhatsApp': '+1-987-654-3210',
        'Is Primary': 'Yes',
        'Notes': 'Primary contact for orders',
      },
      {
        'Customer Number': 'CUS-1001',
        'Contact Name': 'Jane Doe',
        'Position': 'CEO',
        'Department': 'Management',
        'Email': 'jane.doe@xyz.com',
        'Phone': '+1-555-123-4567',
        'Mobile': '',
        'WeChat': '',
        'WhatsApp': '',
        'Is Primary': 'Yes',
        'Notes': '',
      },
    ];

    const contactsWorksheet = XLSX.utils.json_to_sheet(contactsTemplateData);
    contactsWorksheet['!cols'] = [
      { wch: 18 }, // Customer Number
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
      { Sheet: 'Customers', Field: 'Customer Number', Required: 'Optional', Description: '客户编号（留空自动生成，如: CUS-1000）', Example: 'CUS-1000' },
      { Sheet: 'Customers', Field: 'Name', Required: 'Yes', Description: '客户名称（英文全称）', Example: 'ABC Company Ltd.' },
      { Sheet: 'Customers', Field: 'Short Name', Required: 'No', Description: '公司简称（用于日常沟通）', Example: 'ABC' },
      { Sheet: 'Customers', Field: 'Name (CN)', Required: 'No', Description: '客户名称（中文）', Example: 'ABC公司' },
      { Sheet: 'Customers', Field: 'Type', Required: 'No', Description: '客户类型：Prospect(潜在)、Customer(正式)、Key_Account(重点)', Example: 'Customer' },
      { Sheet: 'Customers', Field: 'Industry', Required: 'No', Description: '行业', Example: 'Electronics' },
      { Sheet: 'Customers', Field: 'Country', Required: 'Yes', Description: '国家', Example: 'United States' },
      { Sheet: 'Customers', Field: 'City', Required: 'No', Description: '城市', Example: 'New York' },
      { Sheet: 'Customers', Field: 'Address', Required: 'No', Description: '地址', Example: '123 Main Street' },
      { Sheet: 'Customers', Field: 'Website', Required: 'No', Description: '网站', Example: 'https://www.abc.com' },
      { Sheet: 'Customers', Field: 'Tax ID', Required: 'No', Description: '税号', Example: 'US123456789' },
      { Sheet: 'Customers', Field: 'Rating', Required: 'No', Description: '客户评级（1-5）', Example: '4' },
      { Sheet: 'Customers', Field: 'Credit Limit', Required: 'No', Description: '信用额度', Example: '100000' },
      { Sheet: 'Customers', Field: 'Payment Term', Required: 'No', Description: '付款条款', Example: 'T/T' },
      { Sheet: 'Customers', Field: 'Currency', Required: 'No', Description: '货币', Example: 'USD' },
      { Sheet: 'Customers', Field: 'Email', Required: 'No', Description: '邮箱', Example: 'contact@abc.com' },
      { Sheet: 'Customers', Field: 'Phone', Required: 'No', Description: '电话', Example: '+1-123-456-7890' },
      { Sheet: 'Customers', Field: 'Tags', Required: 'No', Description: '标签（逗号分隔）', Example: 'VIP, Electronics' },
      { Sheet: 'Customers', Field: 'Source', Required: 'No', Description: '来源', Example: 'Exhibition' },
      { Sheet: 'Customers', Field: 'Notes', Required: 'No', Description: '备注', Example: 'Important customer' },
      { Sheet: 'Contacts', Field: 'Customer Number', Required: 'Yes', Description: '客户编号（必须与Customers表中一致）', Example: 'CUS-1000' },
      { Sheet: 'Contacts', Field: 'Contact Name', Required: 'Yes', Description: '联系人姓名', Example: 'John Smith' },
      { Sheet: 'Contacts', Field: 'Position', Required: 'No', Description: '职位', Example: 'Manager' },
      { Sheet: 'Contacts', Field: 'Department', Required: 'No', Description: '部门', Example: 'Sales' },
      { Sheet: 'Contacts', Field: 'Email', Required: 'Yes', Description: '邮箱', Example: 'john@abc.com' },
      { Sheet: 'Contacts', Field: 'Phone', Required: 'No', Description: '电话', Example: '+1-123-456-7890' },
      { Sheet: 'Contacts', Field: 'Mobile', Required: 'No', Description: '手机', Example: '+1-987-654-3210' },
      { Sheet: 'Contacts', Field: 'WeChat', Required: 'No', Description: '微信', Example: 'johnsmith' },
      { Sheet: 'Contacts', Field: 'WhatsApp', Required: 'No', Description: 'WhatsApp', Example: '+1-987-654-3210' },
      { Sheet: 'Contacts', Field: 'Is Primary', Required: 'No', Description: '是否主要联系人（Yes/No）', Example: 'Yes' },
      { Sheet: 'Contacts', Field: 'Notes', Required: 'No', Description: '备注', Example: 'Primary contact' },
    ];

    const instructionsWorksheet = XLSX.utils.json_to_sheet(instructionsData);
    XLSX.utils.book_append_sheet(workbook, instructionsWorksheet, 'Instructions');

    // 设置说明工作表列宽
    instructionsWorksheet['!cols'] = [
      { wch: 12 }, // Sheet
      { wch: 20 }, // Field
      { wch: 12 }, // Required
      { wch: 60 }, // Description
      { wch: 25 }, // Example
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
        'Content-Disposition': 'attachment; filename="customer_import_template.xlsx"',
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
