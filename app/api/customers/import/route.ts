import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ExcelParser } from '@/lib/utils/excel-parser';

/**
 * 从Excel导入客户数据
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const updateExisting = formData.get('update_existing') === 'true';

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    // 读取文件内容
    const arrayBuffer = await file.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // 使用ExcelParser解析文件
    const parsedData = ExcelParser.parseIntelligent(uint8Array);

    if (!parsedData || parsedData.length === 0) {
      return NextResponse.json(
        { error: 'No data found in Excel file' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const results = {
      total: 0,
      success: 0,
      failed: 0,
      updated: 0,
      created: 0,
      contacts: {
        total: 0,
        success: 0,
        failed: 0,
      },
      errors: [] as any[],
    };

    // 分离客户数据和联系人数据
    let customerSheet = null;
    let contactsSheet = null;

    for (const sheet of parsedData) {
      const sheetName = (sheet as any).name?.toLowerCase() || '';
      if (sheetName.includes('customer') || sheetName.includes('客户')) {
        customerSheet = sheet;
      } else if (sheetName.includes('contact') || sheetName.includes('联系人')) {
        contactsSheet = sheet;
      }
    }

    // 如果没有明确的sheet名称，使用第一个sheet作为客户数据，第二个作为联系人
    if (!customerSheet && parsedData.length > 0) {
      customerSheet = parsedData[0];
    }
    if (!contactsSheet && parsedData.length > 1) {
      contactsSheet = parsedData[1];
    }

    // 用于存储客户编号到ID的映射
    const customerNumberToIdMap = new Map<string, string>();

    // 处理客户数据
    if (customerSheet && customerSheet.data && customerSheet.data.length > 0) {
      const dataRows = customerSheet.data;
      results.total += dataRows.length;

      for (const row of dataRows) {
        try {
          // 映射Excel列到数据库字段
          const customerData: any = {
            customer_number: row['Customer Number'] || row['customer_number'] || row['客户编号'],
            name: row['Name'] || row['name'] || row['客户名称'],
            short_name: row['Short Name'] || row['short_name'] || row['简称'] || '',
            name_cn: row['Name (CN)'] || row['name_cn'] || row['中文名称'],
            type: row['Type'] || row['type'] || row['类型'] || 'Prospect',
            industry: row['Industry'] || row['industry'] || row['行业'],
            country: row['Country'] || row['country'] || row['国家'],
            city: row['City'] || row['city'] || row['城市'],
            address: row['Address'] || row['address'] || row['地址'],
            website: row['Website'] || row['website'] || row['网站'],
            tax_id: row['Tax ID'] || row['tax_id'] || row['税号'],
            rating: row['Rating'] || row['rating'] || row['评级'] || 0,
            credit_limit: row['Credit Limit'] || row['credit_limit'] || row['信用额度'] || 0,
            payment_term: row['Payment Term'] || row['payment_term'] || row['付款条款'] || 'T/T',
            currency: row['Currency'] || row['currency'] || row['货币'] || 'USD',
            email: row['Email'] || row['email'] || row['邮箱'],
            phone: row['Phone'] || row['phone'] || row['电话'],
            source: row['Source'] || row['source'] || row['来源'] || 'Other',
            notes: row['Notes'] || row['notes'] || row['备注'],
          };

          // 处理tags（如果有）
          const tagsStr = row['Tags'] || row['tags'] || row['标签'];
          if (tagsStr) {
            customerData.tags = tagsStr.split(',').map((tag: string) => tag.trim());
          }

          // 验证必需字段
          if (!customerData.name) {
            results.failed++;
            results.errors.push({
              row,
              error: 'Missing required field: Name',
            });
            continue;
          }

          if (!customerData.country) {
            results.failed++;
            results.errors.push({
              row,
              error: 'Missing required field: Country',
            });
            continue;
          }

          // 🔧 自动生成客户编号（如果为空）
          if (!customerData.customer_number || customerData.customer_number.trim() === '') {
            // 查询最新的客户编号
            const { data: lastCustomers } = await supabase
              .from('customers')
              .select('customer_number')
              .like('customer_number', 'CUS-%')
              .order('created_at', { ascending: false })
              .limit(1);

            let nextNumber = 1000;
            if (lastCustomers && lastCustomers.length > 0) {
              const match = lastCustomers[0].customer_number.match(/CUS-(\d+)/);
              if (match) {
                nextNumber = parseInt(match[1]) + 1;
              }
            }

            customerData.customer_number = `CUS-${nextNumber}`;
            console.log(`🔢 自动生成客户编号: ${customerData.customer_number} (客户: ${customerData.name})`);
          }

          // 检查客户是否已存在（通过customer_number）
          const { data: existingCustomer } = await supabase
            .from('customers')
            .select('id')
            .eq('customer_number', customerData.customer_number)
            .single();

          if (existingCustomer) {
            if (updateExisting) {
              // 更新现有客户
              const { error: updateError } = await supabase
                .from('customers')
                .update(customerData)
                .eq('id', existingCustomer.id);

              if (updateError) {
                results.failed++;
                results.errors.push({
                  row,
                  error: updateError.message,
                });
              } else {
                results.success++;
                results.updated++;
                // 保存映射关系
                customerNumberToIdMap.set(customerData.customer_number, existingCustomer.id);
              }
            } else {
              results.failed++;
              results.errors.push({
                row,
                error: `Customer with number ${customerData.customer_number} already exists`,
              });
            }
          } else {
            // 创建新客户
            const { data: newCustomer, error: insertError } = await supabase
              .from('customers')
              .insert(customerData)
              .select('id')
              .single();

            if (insertError) {
              results.failed++;
              results.errors.push({
                row,
                error: insertError.message,
              });
            } else {
              results.success++;
              results.created++;
              // 保存映射关系
              if (newCustomer) {
                customerNumberToIdMap.set(customerData.customer_number, newCustomer.id);
              }
            }
          }
        } catch (error: any) {
          results.failed++;
          results.errors.push({
            row,
            error: error.message,
          });
        }
      }
    }

    // 处理联系人数据
    if (contactsSheet && contactsSheet.data && contactsSheet.data.length > 0) {
      const contactRows = contactsSheet.data;
      results.contacts.total = contactRows.length;

      for (const row of contactRows) {
        try {
          const customerNumber = row['Customer Number'] || row['customer_number'] || row['客户编号'];
          const contactName = row['Contact Name'] || row['name'] || row['姓名'];
          const contactEmail = row['Email'] || row['email'] || row['邮箱'];

          if (!customerNumber || !contactName || !contactEmail) {
            results.contacts.failed++;
            results.errors.push({
              row,
              error: 'Missing required contact fields: Customer Number, Contact Name, or Email',
            });
            continue;
          }

          // 查找对应的客户ID
          let customerId = customerNumberToIdMap.get(customerNumber);
          
          // 如果映射中没有，从数据库查询
          if (!customerId) {
            const { data: customer } = await supabase
              .from('customers')
              .select('id')
              .eq('customer_number', customerNumber)
              .single();
            
            if (customer && customer.id) {
              customerId = customer.id;
              customerNumberToIdMap.set(customerNumber, customer.id);
            }
          }

          if (!customerId) {
            results.contacts.failed++;
            results.errors.push({
              row,
              error: `Customer not found with number: ${customerNumber}`,
            });
            continue;
          }

          // 准备联系人数据
          const contactData: any = {
            customer_id: customerId,
            name: contactName,
            position: row['Position'] || row['position'] || row['职位'] || '',
            department: row['Department'] || row['department'] || row['部门'] || '',
            email: contactEmail,
            phone: row['Phone'] || row['phone'] || row['电话'] || '',
            mobile: row['Mobile'] || row['mobile'] || row['手机'] || '',
            wechat: row['WeChat'] || row['wechat'] || row['微信'] || '',
            whatsapp: row['WhatsApp'] || row['whatsapp'] || '',
            is_primary: (row['Is Primary'] || row['is_primary'] || row['主要联系人'] || '').toString().toLowerCase() === 'yes' || 
                       (row['Is Primary'] || row['is_primary'] || row['主要联系人'] || '').toString() === 'true' ||
                       (row['Is Primary'] || row['is_primary'] || row['主要联系人'] || '').toString() === '是',
            notes: row['Notes'] || row['notes'] || row['备注'] || '',
          };

          // 先删除该客户的所有联系人（如果更新模式）
          if (updateExisting) {
            await supabase
              .from('customer_contacts')
              .delete()
              .eq('customer_id', customerId);
          }

          // 插入联系人
          const { error: contactError } = await supabase
            .from('customer_contacts')
            .insert(contactData);

          if (contactError) {
            results.contacts.failed++;
            results.errors.push({
              row,
              error: contactError.message,
            });
          } else {
            results.contacts.success++;
          }
        } catch (error: any) {
          results.contacts.failed++;
          results.errors.push({
            row,
            error: error.message,
          });
        }
      }
    }

    return NextResponse.json({
      success: true,
      results,
    });

  } catch (error: any) {
    console.error('Error importing customers:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to import customers' },
      { status: 500 }
    );
  }
}
