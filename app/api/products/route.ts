import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';
import { initializeProductDirectory } from '@/lib/utils/business-directory-hooks';

// POST /api/products - 创建新产品
export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    // 自动生成 SKU（如果未提供）
    let sku = body.sku;
    if (!sku || sku.trim() === '') {
      const currentYear = new Date().getFullYear();
      
      // 查询当年最大的 SKU 编号
      const { data: lastProducts, error: queryError } = await supabase
        .from('products')
        .select('sku')
        .like('sku', `PRD-${currentYear}-%`)
        .order('sku', { ascending: false })
        .limit(1);

      let startNum = 1;
      
      if (queryError) {
        console.error('Error querying last product SKU:', queryError);
        startNum = Math.floor(Math.random() * 90000) + 10000;
      } else if (lastProducts && lastProducts.length > 0) {
        const match = lastProducts[0].sku.match(/PRD-(\d{4})-(\d{5})/);
        if (match) {
          startNum = parseInt(match[2]) + 1;
        }
      }

      // 尝试生成唯一 SKU，最多尝试 20 次
      const maxAttempts = 20;
      for (let attempts = 0; attempts < maxAttempts; attempts++) {
        const currentNum = startNum + attempts;
        const candidateSku = `PRD-${currentYear}-${String(currentNum).padStart(5, '0')}`;
        
        // 检查 SKU 是否已存在
        const { data: existingProduct, error: checkError } = await supabase
          .from('products')
          .select('sku')
          .eq('sku', candidateSku)
          .maybeSingle();

        if (checkError) {
          console.error('Error checking product SKU:', checkError);
          continue;
        }

        if (!existingProduct) {
          sku = candidateSku;
          console.log(`🔢 自动生成产品 SKU: ${sku} (尝试 ${attempts + 1} 次)`);
          break;
        } else {
          if (attempts < 5) {
            console.warn(`⚠️  产品 SKU ${candidateSku} 已存在，尝试下一个... (${attempts + 1}/${maxAttempts})`);
          }
        }
      }

      if (!sku) {
        throw new Error(`无法生成唯一的产品 SKU（已尝试 ${maxAttempts} 次），请稍后重试`);
      }
    }

    // 准备产品数据
    const productData: any = {
      sku,
      name: body.name,
      name_cn: body.name_cn || null,
      part_number: body.part_number || null,
      description: body.description || null,
      description_cn: body.description_cn || null,
      category_id: body.category_id || null,
      supplier_id: body.supplier_id || null,
      specs: body.specs || null,
      unit: body.unit || 'pcs',
      moq: body.moq || 1,
      price_with_tax: body.price_with_tax || null,
      price_without_tax: body.price_without_tax || null,
      tax_refund_rate: body.tax_refund_rate || null,
      currency: body.currency || 'USD',
      packaging_info: body.packaging_info || null,
      weight: body.weight || null,
      volume: body.volume || null,
      hs_code: body.hs_code || null,
      tags: body.tags || [],
      status: body.status || 'Active',
      notes: body.notes || null,
    };

    // 创建产品
    const { data: product, error: productError } = await supabase
      .from('products')
      .insert(productData)
      .select()
      .single();

    if (productError) {
      console.error('Error creating product:', productError);
      throw productError;
    }

    console.log('✅ 产品创建成功:', product.sku, '-', product.name);

    // 如果提供了项目ID，创建关联
    if (body.project_id) {
      const { error: linkError } = await supabase
        .from('products_projects')
        .insert({
          product_id: product.id,
          project_id: body.project_id,
        });

      if (linkError) {
        console.error('Error linking product to project:', linkError);
        // 不阻断产品创建，只记录错误
      }

      // 📁 初始化产品目录（新文件管理系统）
      try {
        // 查询项目和客户信息
        const { data: projectInfo } = await supabase
          .from('projects')
          .select(`
            name,
            customers!inner (
              name
            )
          `)
          .eq('id', body.project_id)
          .single()
        
        if (projectInfo && projectInfo.customers) {
          const customerName = (projectInfo.customers as any).name
          await initializeProductDirectory(
            customerName,
            projectInfo.name,
            product.name
          )
          console.log(`📁 产品目录已创建: ${customerName}/${projectInfo.name}/products/${product.name}`)
        }
      } catch (dirError) {
        console.error('⚠️ 创建产品目录失败:', dirError)
        // 不影响产品创建流程
      }
    }

    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    console.error('Error in POST /api/products:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET /api/products - 获取产品列表
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    
    const project_id = searchParams.get('project_id');
    const category_id = searchParams.get('category_id');
    const search = searchParams.get('search');
    const status = searchParams.get('status');

    let query = supabase
      .from('products')
      .select(`
        *,
        product_categories:category_id (
          id,
          name,
          name_cn
        )
      `)
      .order('created_at', { ascending: false });

    // 按项目筛选 - 使用多对多关系表
    if (project_id) {
      // 首先查询该项目关联的所有产品ID
      const { data: projectProducts } = await supabase
        .from('products_projects')
        .select('product_id')
        .eq('project_id', project_id);
      
      if (projectProducts && projectProducts.length > 0) {
        const productIds = projectProducts.map((pp: any) => pp.product_id);
        query = query.in('id', productIds);
      } else {
        // 如果项目没有关联的产品，返回空数组
        return NextResponse.json([]);
      }
    }

    // 按分类筛选
    if (category_id) {
      query = query.eq('category_id', category_id);
    }

    // 按状态筛选（默认只显示Active）
    if (status) {
      query = query.eq('status', status);
    } else {
      query = query.eq('status', 'Active');
    }

    // 搜索功能
    if (search) {
      query = query.or(`name.ilike.%${search}%,sku.ilike.%${search}%,part_number.ilike.%${search}%,name_cn.ilike.%${search}%`);
    }

    const { data: products, error } = await query;

    if (error) throw error;

    // 获取产品成本信息
    if (products && products.length > 0) {
      const productIds = products.map((p: any) => p.id);
      
      const { data: costs } = await supabase
        .from('product_cost_history')
        .select('product_id, unit_cost, currency')
        .in('product_id', productIds)
        .eq('is_active', true);
      
      // 将成本信息附加到产品数据
      const costsMap = costs?.reduce((acc: any, cost: any) => {
        acc[cost.product_id] = cost.unit_cost;
        return acc;
      }, {}) || {};
      
      const productsWithCost = products.map((p: any) => ({
        ...p,
        cost_price: costsMap[p.id] || 0,
      }));
      
      return NextResponse.json(productsWithCost);
    }

    return NextResponse.json(products || []);
  } catch (error: any) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
