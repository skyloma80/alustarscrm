import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { ExcelParser } from '@/lib/utils/excel-parser';

/**
 * 从Excel导入项目数据（包含项目产品）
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
      projects: {
        total: 0,
        success: 0,
        failed: 0,
        updated: 0,
        created: 0,
        errors: [] as any[],
      },
      products: {
        total: 0,
        success: 0,
        failed: 0,
        linked: 0,
        errors: [] as any[],
      },
    };

    // 存储项目映射（用于产品关联）
    const projectMap = new Map<string, string>(); // project_number -> project_id

    // 处理每个工作表
    for (const sheet of parsedData) {
      if (!sheet.data || sheet.data.length === 0) continue;

      const sheetName = (sheet.sheetName || '').toLowerCase();

      // 1. 处理项目工作表
      if (sheetName.includes('project') && !sheetName.includes('product')) {
        results.projects.total += sheet.data.length;

        for (const row of sheet.data) {
          try {
            // 映射Excel列到数据库字段
            const projectData: any = {
              project_number: row['Project Number'] || row['project_number'],
              name: row['Project Name'] || row['name'] || row['项目名称'],
              status: row['Status'] || row['status'] || row['状态'],
              stage: row['Stage'] || row['stage'] || row['阶段'],
              probability: row['Probability (%)'] || row['probability'],
              expected_close_date: row['Expected Close Date'] || row['expected_close_date'],
              estimated_value: row['Estimated Value'] || row['estimated_value'] || row['预估金额'],
              currency: row['Currency'] || row['currency'] || row['货币'] || 'USD',
              notes: row['Notes'] || row['notes'] || row['备注'],
            };

            // 查找客户ID
            const customerIdentifier = row['Customer'] || row['Customer Number'];
            if (customerIdentifier) {
              const { data: customer } = await supabase
                .from('customers')
                .select('id')
                .or(`name.eq.${customerIdentifier},customer_number.eq.${customerIdentifier}`)
                .single();

              if (customer) {
                projectData.customer_id = customer.id;
              }
            }

            // 验证必需字段
            if (!projectData.name) {
              results.projects.failed++;
              results.projects.errors.push({
                row,
                error: 'Missing required field: Project Name',
              });
              continue;
            }

            // 自动生成项目编号（如果为空）
            if (!projectData.project_number || projectData.project_number.trim() === '') {
              const { data: lastProjects } = await supabase
                .from('projects')
                .select('project_number')
                .like('project_number', 'PRJ-%')
                .order('created_at', { ascending: false })
                .limit(1);

              let nextNumber = 1000;
              if (lastProjects && lastProjects.length > 0) {
                const match = lastProjects[0].project_number.match(/PRJ-(\d+)/);
                if (match) {
                  nextNumber = parseInt(match[1]) + 1;
                }
              }

              const currentYear = new Date().getFullYear();
              projectData.project_number = `PRJ-${currentYear}-${nextNumber}`;
              console.log(`🔢 自动生成项目编号: ${projectData.project_number} (项目: ${projectData.name})`);
            }

            // 检查项目是否已存在（通过project_number）
            const { data: existingProject } = await supabase
              .from('projects')
              .select('id')
              .eq('project_number', projectData.project_number)
              .single();

            if (existingProject) {
              if (updateExisting) {
                // 更新现有项目
                const { error: updateError } = await supabase
                  .from('projects')
                  .update(projectData)
                  .eq('id', existingProject.id);

                if (updateError) {
                  results.projects.failed++;
                  results.projects.errors.push({
                    row,
                    error: updateError.message,
                  });
                } else {
                  results.projects.success++;
                  results.projects.updated++;
                  projectMap.set(projectData.project_number, existingProject.id);
                }
              } else {
                results.projects.failed++;
                results.projects.errors.push({
                  row,
                  error: `Project with number ${projectData.project_number} already exists`,
                });
              }
            } else {
              // 创建新项目
              const { data: newProject, error: insertError } = await supabase
                .from('projects')
                .insert(projectData)
                .select('id')
                .single();

              if (insertError) {
                results.projects.failed++;
                results.projects.errors.push({
                  row,
                  error: insertError.message,
                });
              } else {
                results.projects.success++;
                results.projects.created++;
                if (newProject) {
                  projectMap.set(projectData.project_number, newProject.id);
                }
              }
            }
          } catch (error: any) {
            results.projects.failed++;
            results.projects.errors.push({
              row,
              error: error.message,
            });
          }
        }
      }

      // 2. 处理项目产品工作表
      if (sheetName.includes('product')) {
        results.products.total += sheet.data.length;

        for (const row of sheet.data) {
          try {
            const projectNumber = row['Project Number'] || row['project_number'];
            const productSKU = row['SKU'] || row['sku'];

            if (!projectNumber || !productSKU) {
              results.products.failed++;
              results.products.errors.push({
                row,
                error: 'Missing Project Number or SKU',
              });
              continue;
            }

            // 获取项目ID
            let projectId: string | undefined;
            if (projectNumber) {
              projectId = projectMap.get(projectNumber);
              
              if (!projectId) {
                const { data: project } = await supabase
                  .from('projects')
                  .select('id')
                  .eq('project_number', projectNumber!)
                  .single();

                if (project) {
                  projectId = project.id;
                  projectMap.set(projectNumber, projectId);
                } else {
                  results.products.failed++;
                  results.products.errors.push({
                    row,
                    error: `Project not found: ${projectNumber}`,
                  });
                  continue;
                }
              }
            }

            // 确保有projectId
            if (!projectId) {
              results.products.failed++;
              results.products.errors.push({
                row,
                error: 'Project ID not found',
              });
              continue;
            }

            // 查找产品
            const { data: product } = await supabase
              .from('products')
              .select('id')
              .eq('sku', productSKU)
              .single();

            if (!product) {
              // 如果产品不存在，创建产品
              const productData: any = {
                sku: productSKU,
                part_number: row['Part Number'] || row['part_number'],
                name: row['Product Name'] || row['name'],
                name_cn: row['Product Name (CN)'] || row['name_cn'],
                description: row['Description'] || row['description'],
                unit: row['Unit'] || row['unit'] || 'pcs',
                moq: row['MOQ'] || row['moq'],
                price_with_tax: row['Price (With Tax)'] || row['price_with_tax'],
                price_without_tax: row['Price (Without Tax)'] || row['price_without_tax'],
                tax_refund_rate: row['Tax Refund Rate (%)'] || row['tax_refund_rate'],
                currency: row['Currency'] || row['currency'] || 'USD',
                weight: row['Weight (kg)'] || row['weight'],
                volume: row['Volume (m³)'] || row['volume'],
                hs_code: row['HS Code'] || row['hs_code'],
                status: row['Status'] || row['status'] || 'Active',
              };

              const tagsStr = row['Tags'] || row['tags'];
              if (tagsStr) {
                productData.tags = tagsStr.split(',').map((tag: string) => tag.trim());
              }

              const { data: newProduct, error: productError } = await supabase
                .from('products')
                .insert(productData)
                .select('id')
                .single();

              if (productError) {
                results.products.failed++;
                results.products.errors.push({
                  row,
                  error: `Failed to create product: ${productError.message}`,
                });
                continue;
              }

              if (newProduct) {
                // 创建项目关联
                await supabase
                  .from('products_projects')
                  .insert({
                    product_id: newProduct.id,
                    project_id: projectId,
                  });

                results.products.success++;
                results.products.linked++;
              }
            } else {
              // 产品已存在，检查是否已关联
              const { data: existingLink } = await supabase
                .from('products_projects')
                .select('id')
                .eq('product_id', product.id)
                .eq('project_id', projectId)
                .single();

              if (!existingLink) {
                // 创建关联
                const { error: linkError } = await supabase
                  .from('products_projects')
                  .insert({
                    product_id: product.id,
                    project_id: projectId,
                  });

                if (linkError) {
                  results.products.failed++;
                  results.products.errors.push({
                    row,
                    error: `Failed to link product: ${linkError.message}`,
                  });
                } else {
                  results.products.success++;
                  results.products.linked++;
                }
              } else {
                results.products.success++;
              }
            }
          } catch (error: any) {
            results.products.failed++;
            results.products.errors.push({
              row,
              error: error.message,
            });
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      results,
    });

  } catch (error: any) {
    console.error('Error importing projects:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to import projects' },
      { status: 500 }
    );
  }
}
