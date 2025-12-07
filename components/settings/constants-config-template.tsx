"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"

/**
 * 常量配置展示模板
 * 用于显示从常量导入的配置数据（不可编辑，无需查询数据库）
 */

interface ConstantsConfigProps<T extends Record<string, any>> {
  title: string
  description: string
  data: readonly T[]
  columns: {
    key: keyof T
    label: string
    render?: (value: any, item: T) => React.ReactNode
  }[]
}

export function ConstantsConfigTemplate<T extends Record<string, any>>({
  title,
  description,
  data,
  columns,
}: ConstantsConfigProps<T>) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{title}</CardTitle>
            <CardDescription className="mt-2">
              {description}
              <Badge variant="secondary" className="ml-3">
                国际标准配置（只读）
              </Badge>
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((col, idx) => (
                  <TableHead key={idx}>{col.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length} className="text-center py-8 text-muted-foreground">
                    No data available
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, rowIdx) => (
                  <TableRow key={rowIdx}>
                    {columns.map((col, colIdx) => (
                      <TableCell key={colIdx}>
                        {col.render ? col.render(item[col.key], item) : String(item[col.key] || '-')}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        <div className="mt-4 text-sm text-muted-foreground">
          <p>💡 这些是国际标准化配置，直接从代码常量读取，无需查询数据库。</p>
          <p>如需修改，请编辑 <code className="bg-muted px-1 py-0.5 rounded">lib/constants/trade-standards.ts</code> 文件。</p>
        </div>
      </CardContent>
    </Card>
  )
}
