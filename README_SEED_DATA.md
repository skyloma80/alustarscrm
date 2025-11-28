# 种子数据执行指南

## ✅ 数据库迁移已完成
所有29个迁移文件已成功应用到远程数据库。

## ✅ 管理员用户已创建
- 邮箱: admin@wedomarex.com
- 密码: admin123456

## 📋 应用种子数据步骤

### 方法：通过Supabase Dashboard SQL Editor（推荐）

1. **访问SQL Editor**
   ```
   https://app.supabase.com/project/cdsxsfrlvdmtwzfplsxy/sql
   ```

2. **依次执行以下文件**（按顺序）

   #### 文件1: `supabase/seeds/01_config_data.sql`
   - 配置数据：Incoterms、货币、支付条款、运输条款、产品分类等
   
   #### 文件2: `supabase/seeds/02_suppliers_data.sql`
   - 示例供应商数据
   
   #### 文件3: `supabase/seeds/03_customers_data.sql`
   - 示例客户数据
   
   #### 文件4: `supabase/seeds/04_products_data.sql`
   - 示例产品数据
   
   #### 文件5: `supabase/seeds/05_ai_agents_data.sql`
   - AI Agent配置：文档产品提取器
   
   #### 文件6: `supabase/seeds/06_projects_data.sql`
   - 示例项目数据
   
   #### 文件7: `supabase/seeds/07_system_settings_data.sql`
   - 系统设置数据
   
   #### 文件8: `supabase/seeds/08_ai_agents_data.sql`
   - AI Agent配置：RFQ报价分析助手
   
   #### 文件9: `supabase/seeds/09_ports_data.sql`
   - 全球主要港口数据
   
   #### 文件10: `supabase/seeds/10_service_providers_data.sql`
   - 服务商数据：货代、报关行、仓储等

### 具体操作步骤

1. 打开Supabase Dashboard SQL Editor
2. 点击"New Query"创建新查询
3. 在VS Code中打开对应的种子文件
4. 复制文件全部内容
5. 粘贴到SQL Editor
6. 点击"Run"执行
7. 检查执行结果，确认无错误
8. 重复步骤2-7，执行下一个文件

### 注意事项

- ⚠️ 必须按顺序执行，因为存在数据依赖关系
- ⚠️ 如果某个文件执行失败，检查错误信息后重试
- ⚠️ 不要重复执行已成功的文件，可能导致主键冲突

## 验证数据库

执行完所有种子数据后，运行以下SQL验证：

```sql
-- 检查配置数据
SELECT COUNT(*) as incoterm_count FROM incoterms;
SELECT COUNT(*) as currency_count FROM currencies;
SELECT COUNT(*) as payment_term_count FROM payment_terms;

-- 检查业务数据
SELECT COUNT(*) as supplier_count FROM suppliers;
SELECT COUNT(*) as customer_count FROM customers;
SELECT COUNT(*) as product_count FROM products;
SELECT COUNT(*) as project_count FROM projects;

-- 检查AI Agents
SELECT name, category, status FROM ai_agents;

-- 检查端口数据
SELECT COUNT(*) as port_count FROM ports;
```

预期结果：
- Incoterms: ~13条
- Currencies: ~10条
- Payment Terms: ~8条
- Suppliers: ~3条
- Customers: ~2条
- Products: ~10条
- Projects: ~2条
- AI Agents: ~2个
- Ports: ~30+条

## 登录测试

完成后访问：http://localhost:3000

使用管理员账号登录：
- 邮箱: admin@wedomarex.com
- 密码: admin123456

---

## 问题排查

### 如果遇到编码问题
某些种子文件可能包含中文字符，如果在Dashboard中显示乱码：
1. 用记事本打开文件
2. 另存为UTF-8编码
3. 重新复制粘贴到SQL Editor

### 如果遇到重复键错误
```sql
-- 清空特定表的数据（谨慎操作）
TRUNCATE TABLE table_name CASCADE;
```

### 如果需要完全重置
重新运行数据库重置命令：
```powershell
supabase db reset --linked
```

然后重新创建用户：
```powershell
node scripts/create-admin-user.js
```
