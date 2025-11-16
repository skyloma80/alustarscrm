# WedoCRM AI 数据入库测试文件

本目录包含用于测试AI数据入库功能的产品明细表格文件。

## 📁 测试文件说明

### 1. `electronics_products_2024.csv` - 电子产品目录
**用途**: 测试标准化、完整的产品数据导入
**特点**:
- ✅ 完整的产品字段信息
- ✅ 标准化的数据格式
- ✅ 包含JSON格式的规格参数
- ✅ 多语言产品名称
- ✅ 15个电子产品记录

**字段包含**:
- SKU, Part Number, Product Name (EN/CN)
- Category, Supplier, Unit, MOQ
- Cost Price, Tax Rate, Weight, Volume
- Packaging Info, HS Code, Status
- Specifications (JSON), Tags, Notes

### 2. `furniture_catalog.csv` - 家具产品目录
**用途**: 测试不同行业的产品数据结构
**特点**:
- ✅ 家具行业特有字段 (尺寸、材质、颜色)
- ✅ 不同的计量单位和包装方式
- ✅ 12个家具产品记录
- ✅ 包含组装要求和保修信息

**字段包含**:
- Item Code, Model, Name (EN/CN)
- Category, Material, Dimensions
- Weight, Unit Price, Min Order
- Color Options, Assembly Required, Warranty

### 3. `mixed_products_messy.csv` - 混合产品数据 (含数据质量问题)
**用途**: 测试AI数据清理和标准化能力
**特点**:
- ⚠️ 包含缺失字段
- ⚠️ 不一致的数据格式
- ⚠️ 混合语言字段
- ⚠️ 不规范的数值格式
- ⚠️ 15个不同类别产品记录

**数据质量问题**:
- 空白字段和缺失数据
- 价格格式不统一 (有逗号分隔符)
- 重量单位不统一 (kg, 吨, L等)
- 中英文字段混合
- 供应商信息缺失

## 🤖 AI测试场景

### 场景1: 标准数据导入
使用 `electronics_products_2024.csv` 测试:
- 字段自动映射准确性
- JSON规格参数解析
- 多语言字段处理
- 标准化数据验证

### 场景2: 行业适配性
使用 `furniture_catalog.csv` 测试:
- 不同行业字段识别
- 自定义字段映射
- 单位转换准确性
- 分类自动识别

### 场景3: 数据清理能力
使用 `mixed_products_messy.csv` 测试:
- 缺失数据处理策略
- 格式标准化能力
- 数据质量评分
- 错误数据标记

## 📊 预期AI处理结果

### 数据质量评分
- **electronics_products_2024.csv**: 95-100分 (优秀)
- **furniture_catalog.csv**: 85-95分 (良好)  
- **mixed_products_messy.csv**: 60-75分 (需要清理)

### 字段映射准确率
- 标准字段: >95%
- 自定义字段: >85%
- JSON规格参数: >90%

### 业务洞察生成
- 产品分类建议
- 价格区间分析
- 供应商分布统计
- 库存建议

## 🚀 使用方法

1. **上传测试文件**:
   ```
   访问 /products/import 页面
   选择测试CSV文件上传
   ```

2. **AI分析过程**:
   - 文件解析和预览
   - AI智能分析和字段映射
   - 数据质量评估
   - 业务洞察生成

3. **结果验证**:
   - 检查导入成功率
   - 验证字段映射准确性
   - 查看AI生成的业务洞察
   - 确认数据质量评分

## 📝 测试检查清单

- [ ] 文件上传成功
- [ ] AI分析完成无错误
- [ ] 字段映射准确
- [ ] 数据质量评分合理
- [ ] 业务洞察有价值
- [ ] 导入数据库成功
- [ ] 产品列表显示正确

## 🔧 故障排除

如果遇到问题:
1. 检查文件编码 (建议UTF-8)
2. 验证CSV格式正确性
3. 确认AI服务正常运行
4. 查看控制台错误日志
