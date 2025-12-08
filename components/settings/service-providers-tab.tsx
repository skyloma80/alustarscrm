"use client"

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { 
  FileCheck,
  Ship,
  ClipboardCheck,
  Shield,
  Truck
} from "lucide-react"
import Link from "next/link"

interface NavItem {
  label: string
  description: string
  icon: any
  path: string
}

const NAV_ITEMS: NavItem[] = [
  { 
    label: "货代公司", 
    description: "管理货运代理服务商",
    icon: Ship,
    path: "/service-providers/freight"
  },
  { 
    label: "报关行", 
    description: "管理报关清关服务商",
    icon: FileCheck,
    path: "/service-providers/customs"
  },
  { 
    label: "验货公司", 
    description: "管理质检验货服务商",
    icon: ClipboardCheck,
    path: "/service-providers/inspection"
  },
  { 
    label: "保险公司", 
    description: "管理货运保险服务商",
    icon: Shield,
    path: "/service-providers/insurance"
  },
  { 
    label: "物流公司", 
    description: "管理物流配送服务商",
    icon: Truck,
    path: "/service-providers/logistics"
  },
]

export function ServiceProvidersTab() {
  return (
    <div>
      <div className="mb-6">
        <h3 className="text-lg font-semibold">服务商管理</h3>
        <p className="text-sm text-muted-foreground mt-1">
          管理外贸业务中的各类服务提供商
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          
          return (
            <Link key={item.label} href={item.path}>
              <Card className="hover:border-primary transition-colors cursor-pointer h-full">
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <CardTitle className="text-base">{item.label}</CardTitle>
                  </div>
                  <CardDescription className="mt-2">
                    {item.description}
                  </CardDescription>
                </CardHeader>
              </Card>
            </Link>
          )
        })}
      </div>

      <div className="mt-6 p-4 bg-muted/50 rounded-lg">
        <p className="text-sm text-muted-foreground">
          💡 <strong>提示：</strong>点击上方卡片可以查看和管理对应的服务商列表，包括添加新服务商、编辑现有服务商信息、设置首选服务商等操作。
        </p>
      </div>
    </div>
  )
}
