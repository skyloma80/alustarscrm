import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import * as XLSX from 'xlsx';

/**
 * 导出供应商数据到Excel
 */
export async function GET() {
  try {
    const supabase = await createClient();

    // 获取所有供应商数据
    const { data: suppliers, error } = await supabase
      .from('suppliers')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching suppliers:', error);
      return NextResponse.json(
        { error: 'Failed to fetch suppliers' },
        { status: 500 }
      );
    }

    if (!suppliers || suppliers.length === 0) {
      return NextResponse.json(
        { error: 'No suppliers found' },
        { status: 404 }
      );
    }

    // 获取所有联系人数据
    const { data: contacts, error: contactsError } = await supabase
      .from('supplier_contacts')
      .select('*')
      .order('supplier_id', { ascending: true })
      .order('is_primary', { ascending: false });

    if (contactsError) {
      console.error('Error fetching contacts:', contactsError);
    }

    // 准备供应商Excel数据
    const excelData = suppliers.map((supplier) => ({
      'Supplier Number': supplier.supplier_number,
      'Name': supplier.name,
      'Short Name': supplier.short_name || '',
      'Name (CN)': supplier.name_cn || '',
      'Type': supplier.type || 'Manufacturer',
      'Industry': supplier.industry || '',
      'Country': supplier.country,
      'City': supplier.city || '',
      'Address': supplier.address || '',
      'Website': supplier.website || '',
      'Tax ID': supplier.tax_id || '',
      'Business Registration No': supplier.business_registration_no || '',
      'Rating': supplier.rating || 0,
      'Payment Term': supplier.payment_term || 'T/T',
      'Currency': supplier.currency || 'CNY',
      'Email': supplier.email || '',
      'Phone': supplier.phone || '',
      'Tags': Array.isArray(supplier.tags) ? supplier.tags.join(', ') : '',
      'Is Active': supplier.is_active ? 'Yes' : 'No',
      'Notes': supplier.notes || '',
    }));

    // 准备联系人Excel数据
    const contactsData = (contacts || []).map((contact) => {
      // 找到对应的供应商编号
      const supplier = suppliers.find(s => s.id === contact.supplier_id);
      return {
        'Supplier Number': supplier?.supplier_number || '',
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
    
    // Sheet 1: 供应商基本信息
    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const columnWidths = [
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
    worksheet['!cols'] = columnWidths;
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Suppliers');

    // Sheet 2: 联系人信息
    if (contactsData.length > 0) {
      const contactsWorksheet = XLSX.utils.json_to_sheet(contactsData);
      const contactsColumnWidths = [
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
        'Content-Disposition': `attachment; filename="suppliers_${new Date().toISOString().split('T')[0]}.xlsx"`,
      },
    });
  } catch (error: any) {
    console.error('Error exporting suppliers:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to export suppliers' },
      { status: 500 }
    );
  }
}
