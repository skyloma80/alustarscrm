import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ExcelParser } from '@/lib/utils/excel-parser';

/**
 * 从Excel导入产品数据
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const projectId = formData.get('project_id') as string;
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
      errors: [] as any[],
    };

    // 处理每个工作表的数据
    for (const sheet of parsedData) {
      if (!sheet.data || sheet.data.length === 0) continue;

      // 获取数据行
      const dataRows = sheet.data;
      results.total += dataRows.length;

      for (const row of dataRows) {
        try {
          // 映射Excel列到数据库字段
          const productData: any = {
            sku: row['SKU'] || row['sku'],
            part_number: row['Part Number'] || row['part_number'],
            name: row['Product Name'] || row['name'] || row['产品名称'],
            name_cn: row['Product Name (CN)'] || row['name_cn'] || row['产品名称（中文）'],
            description: row['Description'] || row['description'] || row['描述'],
            unit: row['Unit'] || row['unit'] || row['单位'] || 'pcs',
            moq: row['MOQ'] || row['moq'],
            price_with_tax: row['Price (With Tax)'] || row['price_with_tax'] || row['含税价格'],
            price_without_tax: row['Price (Without Tax)'] || row['price_without_tax'] || row['不含税价格'],
            tax_refund_rate: row['Tax Refund Rate (%)'] || row['tax_refund_rate'] || row['退税率'],
            currency: row['Currency'] || row['currency'] || row['货币'] || 'USD',
            weight: row['Weight (kg)'] || row['weight'] || row['重量'],
            volume: row['Volume (m³)'] || row['volume'] || row['体积'],
            hs_code: row['HS Code'] || row['hs_code'],
            status: row['Status'] || row['status'] || row['状态'] || 'Active',
            notes: row['Notes'] || row['notes'] || row['备注'],
          };

          // 处理tags（如果有）
          const tagsStr = row['Tags'] || row['tags'] || row['标签'];
          if (tagsStr) {
            productData.tags = tagsStr.split(',').map((tag: string) => tag.trim());
          }

          // 注意：不再设置project_id字段，改用products_projects关联表

          // 验证必需字段（只要求产品名称）
          if (!productData.name) {
            results.failed++;
            results.errors.push({
              row,
              error: 'Missing required field: Product Name',
            });
            continue;
          }

          // 🔧 自动生成 SKU（如果为空）
          if (!productData.sku || productData.sku.trim() === '') {
            // 查询最新的产品编号
            const { data: lastProducts } = await supabase
              .from('products')
              .select('sku')
              .like('sku', 'PRD-%')
              .order('created_at', { ascending: false })
              .limit(1);

            let nextNumber = 1000;
            if (lastProducts && lastProducts.length > 0) {
              const match = lastProducts[0].sku.match(/PRD-(\d+)/);
              if (match) {
                nextNumber = parseInt(match[1]) + 1;
              }
            }

            const currentYear = new Date().getFullYear();
            productData.sku = `PRD-${currentYear}-${nextNumber}`;
            console.log(`🔢 自动生成产品 SKU: ${productData.sku} (产品: ${productData.name})`);
          }

          // 检查产品是否已存在（通过SKU）
          const { data: existingProduct } = await supabase
            .from('products')
            .select('id')
            .eq('sku', productData.sku)
            .single();

          if (existingProduct) {
            if (updateExisting) {
              // 更新现有产品
              const { error: updateError } = await supabase
                .from('products')
                .update(productData)
                .eq('id', existingProduct.id);

              if (updateError) {
                results.failed++;
                results.errors.push({
                  row,
                  error: updateError.message,
                });
              } else {
                results.success++;
                results.updated++;

                // 如果指定了项目ID，确保关联记录存在
                if (projectId) {
                  const { data: existingLink } = await supabase
                    .from('products_projects')
                    .select('id')
                    .eq('product_id', existingProduct.id)
                    .eq('project_id', projectId)
                    .single();

                  if (!existingLink) {
                    await supabase
                      .from('products_projects')
                      .insert({
                        product_id: existingProduct.id,
                        project_id: projectId,
                      });
                  }
                }
              }
            } else {
              results.failed++;
              results.errors.push({
                row,
                error: `Product with SKU ${productData.sku} already exists`,
              });
            }
          } else {
            // 创建新产品
            const { data: newProduct, error: insertError } = await supabase
              .from('products')
              .insert(productData)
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

              // 如果指定了项目ID，创建项目关联
              if (projectId && newProduct) {
                const { error: linkError } = await supabase
                  .from('products_projects')
                  .insert({
                    product_id: newProduct.id,
                    project_id: projectId,
                  });

                if (linkError) {
                  console.error('Failed to link product to project:', linkError);
                }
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

    return NextResponse.json({
      success: true,
      results,
    });

  } catch (error: any) {
    console.error('Error importing products:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to import products' },
      { status: 500 }
    );
  }
}
