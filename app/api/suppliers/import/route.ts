import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ExcelParser } from '@/lib/utils/excel-parser';

/**
 * 从Excel导入供应商数据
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

    // 分离供应商数据和联系人数据
    let supplierSheet = null;
    let contactsSheet = null;

    for (const sheet of parsedData) {
      const sheetName = (sheet as any).name?.toLowerCase() || '';
      if (sheetName.includes('supplier') || sheetName.includes('供应商')) {
        supplierSheet = sheet;
      } else if (sheetName.includes('contact') || sheetName.includes('联系人')) {
        contactsSheet = sheet;
      }
    }

    // 如果没有明确的sheet名称，使用第一个sheet作为供应商数据，第二个作为联系人
    if (!supplierSheet && parsedData.length > 0) {
      supplierSheet = parsedData[0];
    }
    if (!contactsSheet && parsedData.length > 1) {
      contactsSheet = parsedData[1];
    }

    // 用于存储供应商编号到ID的映射
    const supplierNumberToIdMap = new Map<string, string>();

    // 处理供应商数据
    if (supplierSheet && supplierSheet.data && supplierSheet.data.length > 0) {
      const dataRows = supplierSheet.data;
      results.total += dataRows.length;

      for (const row of dataRows) {
        try {
          // 映射Excel列到数据库字段
          const supplierData: any = {
            supplier_number: row['Supplier Number'] || row['supplier_number'] || row['供应商编号'],
            name: row['Name'] || row['name'] || row['供应商名称'],
            short_name: row['Short Name'] || row['short_name'] || row['简称'] || '',
            name_cn: row['Name (CN)'] || row['name_cn'] || row['中文名称'],
            type: row['Type'] || row['type'] || row['类型'] || 'Manufacturer',
            industry: row['Industry'] || row['industry'] || row['行业'],
            country: row['Country'] || row['country'] || row['国家'],
            city: row['City'] || row['city'] || row['城市'],
            address: row['Address'] || row['address'] || row['地址'],
            website: row['Website'] || row['website'] || row['网站'],
            tax_id: row['Tax ID'] || row['tax_id'] || row['税号'],
            business_registration_no: row['Business Registration No'] || row['business_registration_no'] || row['注册号'],
            rating: row['Rating'] || row['rating'] || row['评级'] || 0,
            payment_term: row['Payment Term'] || row['payment_term'] || row['付款条款'] || 'T/T',
            currency: row['Currency'] || row['currency'] || row['货币'] || 'CNY',
            email: row['Email'] || row['email'] || row['邮箱'],
            phone: row['Phone'] || row['phone'] || row['电话'],
            notes: row['Notes'] || row['notes'] || row['备注'],
          };

          // 处理is_active
          const isActiveValue = row['Is Active'] || row['is_active'] || row['是否活跃'];
          if (isActiveValue) {
            supplierData.is_active = ['Yes', 'yes', 'Y', 'y', 'true', 'TRUE', '是', '1', 1, true].includes(isActiveValue);
          }

          // 处理tags（如果有）
          const tagsStr = row['Tags'] || row['tags'] || row['标签'];
          if (tagsStr) {
            supplierData.tags = tagsStr.split(',').map((tag: string) => tag.trim());
          }

          // 验证必需字段
          if (!supplierData.name) {
            results.failed++;
            results.errors.push({
              row,
              error: 'Missing required field: Name',
            });
            continue;
          }

          if (!supplierData.country) {
            results.failed++;
            results.errors.push({
              row,
              error: 'Missing required field: Country',
            });
            continue;
          }

          // 🔧 自动生成供应商编号（如果为空）
          if (!supplierData.supplier_number || supplierData.supplier_number.trim() === '') {
            // 查询最新的供应商编号
            const { data: lastSuppliers } = await supabase
              .from('suppliers')
              .select('supplier_number')
              .like('supplier_number', 'SUP-%')
              .order('created_at', { ascending: false })
              .limit(1);

            let nextNumber = 1000;
            if (lastSuppliers && lastSuppliers.length > 0) {
              const match = lastSuppliers[0].supplier_number.match(/SUP-(\d+)/);
              if (match) {
                nextNumber = parseInt(match[1]) + 1;
              }
            }

            supplierData.supplier_number = `SUP-${nextNumber}`;
            console.log(`🔢 自动生成供应商编号: ${supplierData.supplier_number} (供应商: ${supplierData.name})`);
          }

          // 检查供应商是否已存在（通过supplier_number）
          const { data: existingSupplier } = await supabase
            .from('suppliers')
            .select('id')
            .eq('supplier_number', supplierData.supplier_number)
            .single();

          if (existingSupplier) {
            if (updateExisting) {
              // 更新现有供应商
              const { error: updateError } = await supabase
                .from('suppliers')
                .update(supplierData)
                .eq('id', existingSupplier.id);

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
                supplierNumberToIdMap.set(supplierData.supplier_number, existingSupplier.id);
              }
            } else {
              results.failed++;
              results.errors.push({
                row,
                error: `Supplier with number ${supplierData.supplier_number} already exists`,
              });
            }
          } else {
            // 创建新供应商
            const { data: newSupplier, error: insertError } = await supabase
              .from('suppliers')
              .insert(supplierData)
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
              if (newSupplier) {
                supplierNumberToIdMap.set(supplierData.supplier_number, newSupplier.id);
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
          const supplierNumber = row['Supplier Number'] || row['supplier_number'] || row['供应商编号'];
          const contactName = row['Contact Name'] || row['name'] || row['姓名'];
          const contactEmail = row['Email'] || row['email'] || row['邮箱'];

          if (!supplierNumber || !contactName || !contactEmail) {
            results.contacts.failed++;
            results.errors.push({
              row,
              error: 'Missing required contact fields: Supplier Number, Contact Name, or Email',
            });
            continue;
          }

          // 查找对应的供应商ID
          let supplierId = supplierNumberToIdMap.get(supplierNumber);
          
          // 如果映射中没有，从数据库查询
          if (!supplierId) {
            const { data: supplier } = await supabase
              .from('suppliers')
              .select('id')
              .eq('supplier_number', supplierNumber)
              .single();
            
            if (supplier && supplier.id) {
              supplierId = supplier.id;
              supplierNumberToIdMap.set(supplierNumber, supplier.id);
            }
          }

          if (!supplierId) {
            results.contacts.failed++;
            results.errors.push({
              row,
              error: `Supplier not found with number: ${supplierNumber}`,
            });
            continue;
          }

          // 准备联系人数据
          const contactData: any = {
            supplier_id: supplierId,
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

          // 先删除该供应商的所有联系人（如果更新模式）
          if (updateExisting) {
            await supabase
              .from('supplier_contacts')
              .delete()
              .eq('supplier_id', supplierId);
          }

          // 插入联系人
          const { error: contactError } = await supabase
            .from('supplier_contacts')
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
    console.error('Error importing suppliers:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to import suppliers' },
      { status: 500 }
    );
  }
}
