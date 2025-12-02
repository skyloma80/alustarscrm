# 🚨 紧急修复步骤 - 中文文件名上传问题

## ⚠️ 当前状态

您的浏览器**还在使用旧代码**，需要强制刷新才能加载新的修复代码。

---

## ✅ 立即执行以下步骤

### 第 1 步：关闭所有浏览器标签页

```
1. 关闭所有打开的项目页面
2. 确保没有任何标签页还在运行旧代码
```

### 第 2 步：清除浏览器缓存并强制刷新

**选择以下任一方法**：

#### 方法 A：快捷键（推荐）
```
Windows/Linux: Ctrl + Shift + R
或: Ctrl + F5

Mac: Cmd + Shift + R
```

#### 方法 B：手动清除
```
1. 按 F12 打开开发者工具
2. 右键点击刷新按钮
3. 选择"清空缓存并硬性重新加载"
```

#### 方法 C：清除所有缓存
```
Chrome/Edge:
1. Ctrl + Shift + Delete
2. 选择"缓存的图片和文件"
3. 时间范围：全部
4. 点击"清除数据"
```

---

### 第 3 步：重新打开页面

```
1. 访问 http://localhost:3000/files
2. 等待页面完全加载
```

---

### 第 4 步：确认代码已更新

打开浏览器控制台（F12），查看是否有新的调试日志：

**应该看到**：
```javascript
🔧 cleanPathComponent: "基础数据导出_2025-11-21.xlsx" → "%E5%9F%BA..."
```

**如果还看不到这个日志**，说明代码还没更新，请重复第 2 步。

---

### 第 5 步：测试上传

```
1. 选择一个位置（例如客户节点）
2. 上传中文文件名的文件：基础数据导出_2025-11-21.xlsx
3. 观察控制台输出
```

---

## 📊 预期日志输出

### 正确的日志应该是：

```javascript
📤 开始上传文件
📁 客户节点上传: scope=customer, refId=cus-001
🚀 调用上传 API: fileName=基础数据导出_2025-11-21.xlsx

🔧 cleanPathComponent: "American Import Solutions LLC" → "American_Import_Solutions_LLC"
🔧 cleanPathComponent: "基础数据导出_2025-11-21.xlsx" → "%E5%9F%BA%E7%A1%80%E6%95%B0%E6%8D%AE%E5%AF%BC%E5%87%BA_2025-11-21.xlsx"

🔧 generateFilePath 调用参数:
  fileName: "基础数据导出_2025-11-21.xlsx"

📁 Generated hierarchical path: American_Import_Solutions_LLC/%E5%9F%BA%E7%A1%80%E6%95%B0%E6%8D%AE%E5%AF%BC%E5%87%BA_2025-11-21.xlsx

✅ File uploaded successfully
```

**关键点**：
- ✅ 路径中文件名应该是 URL 编码格式（%E5%9F...）
- ✅ 不再是纯中文
- ✅ 上传成功

---

## ❌ 如果还是失败

### 检查开发服务器

**可能需要重启开发服务器**：

```bash
# 1. 停止当前服务器
Ctrl + C

# 2. 重新启动
npm run dev
# 或
yarn dev
```

### 等待编译完成

```
✓ Compiled successfully
○ Compiled /files in XXXms
```

### 再次刷新浏览器

```
Ctrl + Shift + R (强制刷新)
```

---

## 🔍 故障排查

### 问题 1：还是看到中文路径

**日志显示**：
```
📁 Generated hierarchical path: American_Import_Solutions_LLC/基础数据导出.xlsx
                                                              ↑ 还是中文
```

**原因**：代码还没更新

**解决**：
1. 确认开发服务器正在运行
2. 等待编译完成
3. 硬刷新浏览器（Ctrl+Shift+R）
4. 如果还不行，重启开发服务器

---

### 问题 2：没有看到调试日志

**没有看到**：
```
🔧 cleanPathComponent: ...
```

**原因**：旧代码还在运行

**解决**：
1. 关闭所有标签页
2. 清除浏览器缓存
3. 重新打开页面

---

### 问题 3：开发服务器编译错误

**错误信息**：
```
× Failed to compile
```

**解决**：
1. 检查语法错误
2. 运行 `npm install` 确保依赖正确
3. 重启开发服务器

---

## 📞 仍然有问题？

如果执行上述所有步骤后仍然失败，请提供：

1. **控制台完整日志**（从上传开始到报错的所有日志）
2. **开发服务器输出**（终端中的编译信息）
3. **错误截图**

---

## ✅ 成功标志

上传成功后，您应该看到：

1. **控制台日志**：
   ```
   ✅ File uploaded successfully: .../编码后的文件名.xlsx
   ```

2. **Toast 提示**：
   ```
   ✅ 上传完成
   成功: 1 个文件, 失败: 0 个文件
   ```

3. **文件列表**：
   - 文件出现在列表中
   - 文件名显示为中文（自动解码）
   - 可以正常下载

---

**现在请立即执行第 1-5 步，然后告诉我结果！** 🚀
