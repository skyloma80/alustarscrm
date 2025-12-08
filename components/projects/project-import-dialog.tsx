'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Upload, FileSpreadsheet, AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface ProjectImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete?: () => void;
}

export function ProjectImportDialog({
  open,
  onOpenChange,
  onImportComplete,
}: ProjectImportDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [updateExisting, setUpdateExisting] = useState(true);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // 验证文件类型
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel',
      ];
      
      if (!validTypes.includes(selectedFile.type) && 
          !selectedFile.name.endsWith('.xlsx') && 
          !selectedFile.name.endsWith('.xls')) {
        alert('请选择有效的Excel文件 (.xlsx, .xls)');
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

      const response = await fetch('/api/projects/import', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (response.ok) {
        setResults(data.results);
        
        // 如果导入成功，通知父组件刷新
        if ((data.results.projects.success > 0 || data.results.products.success > 0) && onImportComplete) {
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
    setUpdateExisting(true);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>从Excel导入项目</DialogTitle>
          <DialogDescription>
            上传Excel文件以批量导入项目及项目产品数据。支持 .xlsx, .xls 格式。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* 文件上传区域 */}
          <div className="space-y-2">
            <Label htmlFor="excel-file">选择Excel文件</Label>
            <div className="flex items-center gap-2">
              <Input
                id="excel-file"
                type="file"
                accept=".xlsx,.xls"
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
              更新已存在的项目（根据项目编号匹配）
            </Label>
          </div>

          {/* Excel格式说明 */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="text-sm space-y-2">
                <p className="font-medium">Excel文件格式要求：</p>
                <div className="space-y-3">
                  <div>
                    <p className="font-medium text-slate-700">工作表1 - Projects:</p>
                    <ul className="list-disc list-inside space-y-1 text-slate-600 ml-2">
                      <li>必需列：Project Name</li>
                      <li>可选列：Project Number（留空自动生成）, Customer, Status, Stage, Probability (%), Expected Close Date, Estimated Value, Currency, Notes</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-slate-700">工作表2 - Project Products（可选）:</p>
                    <ul className="list-disc list-inside space-y-1 text-slate-600 ml-2">
                      <li>必需列：Project Number, SKU, Product Name</li>
                      <li>可选列：Part Number, Description, Unit, MOQ, Price, Currency, Weight, Volume, HS Code等</li>
                      <li>产品会自动关联到对应的项目</li>
                    </ul>
                  </div>
                </div>
              </div>
            </AlertDescription>
          </Alert>

          {/* 导入结果 */}
          {results && (
            <div className="space-y-4">
              {/* 项目导入结果 */}
              <div className="space-y-2">
                <h4 className="font-medium text-sm">项目导入结果</h4>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <div className="text-sm text-slate-600">总计</div>
                    <div className="text-2xl font-bold text-blue-600">{results.projects.total}</div>
                  </div>
                  <div className="p-3 bg-green-50 rounded-lg">
                    <div className="flex items-center gap-1 text-sm text-slate-600">
                      <CheckCircle2 className="h-3 w-3" />
                      成功
                    </div>
                    <div className="text-2xl font-bold text-green-600">{results.projects.success}</div>
                    <div className="text-xs text-slate-500">
                      新建: {results.projects.created} | 更新: {results.projects.updated}
                    </div>
                  </div>
                  <div className="p-3 bg-red-50 rounded-lg">
                    <div className="flex items-center gap-1 text-sm text-slate-600">
                      <XCircle className="h-3 w-3" />
                      失败
                    </div>
                    <div className="text-2xl font-bold text-red-600">{results.projects.failed}</div>
                  </div>
                </div>

                {/* 项目错误详情 */}
                {results.projects.errors && results.projects.errors.length > 0 && (
                  <div className="max-h-32 overflow-y-auto border rounded-lg p-3 bg-slate-50">
                    <div className="text-sm font-medium mb-2">项目错误详情：</div>
                    <div className="space-y-2">
                      {results.projects.errors.slice(0, 5).map((error: any, index: number) => (
                        <div key={index} className="text-xs text-red-600 border-l-2 border-red-300 pl-2">
                          <div className="font-medium">行 {index + 1}:</div>
                          <div>{error.error}</div>
                        </div>
                      ))}
                      {results.projects.errors.length > 5 && (
                        <div className="text-xs text-slate-500 italic">
                          ...还有 {results.projects.errors.length - 5} 个错误
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 产品导入结果 */}
              {results.products.total > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">产品关联结果</h4>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <div className="text-sm text-slate-600">总计</div>
                      <div className="text-2xl font-bold text-blue-600">{results.products.total}</div>
                    </div>
                    <div className="p-3 bg-green-50 rounded-lg">
                      <div className="flex items-center gap-1 text-sm text-slate-600">
                        <CheckCircle2 className="h-3 w-3" />
                        成功
                      </div>
                      <div className="text-2xl font-bold text-green-600">{results.products.success}</div>
                      <div className="text-xs text-slate-500">
                        已关联: {results.products.linked}
                      </div>
                    </div>
                    <div className="p-3 bg-red-50 rounded-lg">
                      <div className="flex items-center gap-1 text-sm text-slate-600">
                        <XCircle className="h-3 w-3" />
                        失败
                      </div>
                      <div className="text-2xl font-bold text-red-600">{results.products.failed}</div>
                    </div>
                  </div>

                  {/* 产品错误详情 */}
                  {results.products.errors && results.products.errors.length > 0 && (
                    <div className="max-h-32 overflow-y-auto border rounded-lg p-3 bg-slate-50">
                      <div className="text-sm font-medium mb-2">产品错误详情：</div>
                      <div className="space-y-2">
                        {results.products.errors.slice(0, 5).map((error: any, index: number) => (
                          <div key={index} className="text-xs text-red-600 border-l-2 border-red-300 pl-2">
                            <div className="font-medium">行 {index + 1}:</div>
                            <div>{error.error}</div>
                          </div>
                        ))}
                        {results.products.errors.length > 5 && (
                          <div className="text-xs text-slate-500 italic">
                            ...还有 {results.products.errors.length - 5} 个错误
                          </div>
                        )}
                      </div>
                    </div>
                  )}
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
