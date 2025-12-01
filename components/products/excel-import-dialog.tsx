'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, XCircle, Download } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ExcelImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId?: string;
  onImportComplete?: () => void;
}

export function ExcelImportDialog({
  open,
  onOpenChange,
  projectId,
  onImportComplete,
}: ExcelImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [updateExisting, setUpdateExisting] = useState(true); // 默认勾选
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // 验证文件类型
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
        'text/csv',
      ];
      
      if (!validTypes.includes(selectedFile.type) && 
          !selectedFile.name.endsWith('.xlsx') && 
          !selectedFile.name.endsWith('.xls') &&
          !selectedFile.name.endsWith('.csv')) {
        alert('请选择有效的Excel文件 (.xlsx, .xls, .csv)');
        return;
      }

      setFile(selectedFile);
      setResults(null);
    }
  };

  const handleImport = async () => {
    if (!file) {
      alert('请先选择文件');
      return;
    }

    setImporting(true);
    setResults(null);

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('update_existing', updateExisting.toString());
      
      if (projectId) {
        formData.append('project_id', projectId);
      }

      const response = await fetch('/api/products/import', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setResults(data.results);
        
        // 如果导入成功，通知父组件刷新
        if (data.results.success > 0 && onImportComplete) {
          onImportComplete();
        }
      } else {
        alert(data.error || '导入失败');
      }
    } catch (error) {
      console.error('Import error:', error);
      alert('导入过程中出现错误');
    } finally {
      setImporting(false);
    }
  };

  const handleClose = () => {
    setFile(null);
    setResults(null);
    setUpdateExisting(true); // 重置为默认勾选状态
    onOpenChange(false);
  };

  const handleDownloadTemplate = async () => {
    try {
      const response = await fetch('/api/products/template');
      
      if (response.ok) {
        const blob = await response.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = 'product_import_template.xlsx';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(downloadUrl);
        document.body.removeChild(a);
      } else {
        alert('模板下载失败');
      }
    } catch (error) {
      console.error('Error downloading template:', error);
      alert('模板下载过程中出现错误');
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle>从Excel导入产品</DialogTitle>
              <DialogDescription>
                上传Excel文件以批量导入产品数据。支持 .xlsx, .xls, .csv 格式。
              </DialogDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleDownloadTemplate}
              disabled={importing}
            >
              <Download className="h-4 w-4 mr-2" />
              下载模板
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 文件上传区域 */}
          <div className="space-y-2">
            <Label htmlFor="excel-file">选择Excel文件</Label>
            <div className="flex items-center gap-2">
              <Input
                id="excel-file"
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                disabled={importing}
              />
              {file && (
                <div className="flex items-center gap-2 text-sm text-green-600">
                  <FileSpreadsheet className="h-4 w-4" />
                  <span>{file.name}</span>
                </div>
              )}
            </div>
          </div>

          {/* 选项 */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="update-existing"
              checked={updateExisting}
              onCheckedChange={(checked) => setUpdateExisting(checked as boolean)}
              disabled={importing}
            />
            <Label
              htmlFor="update-existing"
              className="text-sm font-normal cursor-pointer"
            >
              更新已存在的产品（根据SKU匹配）
            </Label>
          </div>

          {/* Excel格式说明 */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="text-sm space-y-2">
                <p className="font-medium">Excel文件格式要求：</p>
                <ul className="list-disc list-inside space-y-1 text-slate-600">
                  <li>必需列：SKU, Product Name</li>
                  <li>可选列：Part Number, Product Name (CN), Description, Unit, MOQ, Price (With Tax), Price (Without Tax), Tax Refund Rate (%), Currency, Weight (kg), Volume (m³), HS Code, Status, Tags, Notes</li>
                  <li>第一行应为列标题</li>
                  <li>SKU必须唯一</li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>

          {/* 导入结果 */}
          {results && (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-blue-50 rounded-lg">
                  <div className="text-sm text-slate-600">总计</div>
                  <div className="text-2xl font-bold text-blue-600">{results.total}</div>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-1 text-sm text-slate-600">
                    <CheckCircle2 className="h-3 w-3" />
                    成功
                  </div>
                  <div className="text-2xl font-bold text-green-600">{results.success}</div>
                  <div className="text-xs text-slate-500">
                    新建: {results.created} | 更新: {results.updated}
                  </div>
                </div>
                <div className="p-3 bg-red-50 rounded-lg">
                  <div className="flex items-center gap-1 text-sm text-slate-600">
                    <XCircle className="h-3 w-3" />
                    失败
                  </div>
                  <div className="text-2xl font-bold text-red-600">{results.failed}</div>
                </div>
              </div>

              {/* 错误详情 */}
              {results.errors && results.errors.length > 0 && (
                <div className="max-h-48 overflow-y-auto border rounded-lg p-3 bg-slate-50">
                  <div className="text-sm font-medium mb-2">错误详情：</div>
                  <div className="space-y-2">
                    {results.errors.slice(0, 10).map((error: any, index: number) => (
                      <div key={index} className="text-xs text-red-600 border-l-2 border-red-300 pl-2">
                        <div className="font-medium">行 {index + 1}:</div>
                        <div>{error.error}</div>
                      </div>
                    ))}
                    {results.errors.length > 10 && (
                      <div className="text-xs text-slate-500 italic">
                        ...还有 {results.errors.length - 10} 个错误
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={handleClose}
            disabled={importing}
          >
            {results ? '关闭' : '取消'}
          </Button>
          {!results && (
            <Button
              onClick={handleImport}
              disabled={!file || importing}
            >
              {importing ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
                  导入中...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  开始导入
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
