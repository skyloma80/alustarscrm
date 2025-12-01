import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import * as XLSX from 'xlsx';

/**
 * 导出客户数据到Excel
 */
export async function GET() {
  try {
    const supabase = await createClient();

    // 获取所有客户数据
    const { data: customers, error } = await supabase
      .from('customers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching customers:', error);
      return NextResponse.json(
        { error: 'Failed to fetch customers' },
        { status: 500 }
      );
    }

    if (!customers || customers.length === 0) {
      return NextResponse.json(
        { error: 'No customers found' },
        { status: 404 }
      );
    }

    // 获取所有联系人数据
    const { data: contacts, error: contactsError } = await supabase
      .from('customer_contacts')
      .select('*')
      .order('customer_id', { ascending: true })
      .order('is_primary', { ascending: false });

    if (contactsError) {
      console.error('Error fetching contacts:', contactsError);
    }

    // 准备客户Excel数据
    const excelData = customers.map((customer) => ({
      'Customer Number': customer.customer_number,
      'Name': customer.name,
      'Short Name': customer.short_name || '',
      'Name (CN)': customer.name_cn || '',
      'Type': customer.type || 'Prospect',
      'Industry': customer.industry || '',
      'Country': customer.country,
      'City': customer.city || '',
      'Address': customer.address || '',
      'Website': customer.website || '',
      'Tax ID': customer.tax_id || '',
      'Rating': customer.rating || 0,
      'Credit Limit': customer.credit_limit || 0,
      'Payment Term': customer.payment_term || 'T/T',
      'Currency': customer.currency || 'USD',
      'Email': customer.email || '',
      'Phone': customer.phone || '',
      'Tags': Array.isArray(customer.tags) ? customer.tags.join(', ') : '',
      'Source': customer.source || 'Other',
      'Notes': customer.notes || '',
    }));

    // 准备联系人Excel数据
    const contactsData = (contacts || []).map((contact) => {
      // 找到对应的客户编号
      const customer = customers.find(c => c.id === contact.customer_id);
      return {
        'Customer Number': customer?.customer_number || '',
        'Contact Name': contact.name,
        'Position': contact.position || '',
        'Department': contact.department || '',
        'Email': contact.email,
        'Phone': contact.phone || '',
        'Mobile': contact.mobile || '',
        'WeChat': contact.wechat || '',
        'WhatsApp': contact.whatsapp || '',
        'Is Primary': contact.is_primary ? 'Yes' : 'No',
        'Notes': contact.notes || '',
      };
    });

    // 创建工作簿和工作表
    const workbook = XLSX.utils.book_new();
    
    // Sheet 1: 客户基本信息
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const columnWidths = [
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
    worksheet['!cols'] = columnWidths;
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Customers');

    // Sheet 2: 联系人信息
    if (contactsData.length > 0) {
      const contactsWorksheet = XLSX.utils.json_to_sheet(contactsData);
      const contactsColumnWidths = [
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
      contactsWorksheet['!cols'] = contactsColumnWidths;
      XLSX.utils.book_append_sheet(workbook, contactsWorksheet, 'Contacts');
    }

    // 生成Excel文件
    const excelBuffer = XLSX.write(workbook, {
      type: 'buffer',
      bookType: 'xlsx',
    });

    // 返回文件
    return new NextResponse(excelBuffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="customers_${new Date().toISOString().split('T')[0]}.xlsx"`,
      },
    });
  } catch (error: any) {
    console.error('Error exporting customers:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to export customers' },
      { status: 500 }
    );
  }
}
