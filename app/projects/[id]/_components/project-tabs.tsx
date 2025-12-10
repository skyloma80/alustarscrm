'use client'

import { useState, useEffect, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import OverviewTab from "./overview-tab"
import ProductsTab from "./products-tab"
import ProductCostTab from "./product-cost-tab"
import RFQsTab from "./rfqs-tab"
import PurchaseOrdersTab from "./purchase-orders-tab"
import QuotationsTab from "./quotations-tab"
import SalesOrdersTab from "./sales-orders-tab"

export type ProjectDocument = {
  id: string
  name: string
  size: string
  uploadedAt: string
  downloadUrl?: string
}

type ProjectTabsProps = {
  projectId: string
  project: any
  customer: any
  documents: ProjectDocument[]
}

export function ProjectTabs({ projectId, project, customer, documents }: ProjectTabsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [activeTab, setActiveTab] = useState(searchParams.get('tab') || 'overview')

  // 同步 URL 参数到状态
  useEffect(() => {
    const tab = searchParams.get('tab') || 'overview'
    setActiveTab(tab)
  }, [searchParams])

  const handleTabChange = (value: string) => {
    // 立即更新UI
    setActiveTab(value)
    
    // 异步更新URL（不阻塞UI）
    startTransition(() => {
      const params = new URLSearchParams(searchParams.toString())
      params.set('tab', value)
      router.replace(`?${params.toString()}`, { scroll: false })
    })
  }

  // 统一的Tab样式 - 移除过渡动画，提升响应速度，减少padding
  const tabTriggerClass = "rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-2 sm:px-3 py-1.5 sm:py-2 text-sm font-medium text-gray-700 data-[state=active]:text-primary transition-none"

  return (
    <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
      <TabsList className="w-full h-auto bg-transparent border-b-2 border-gray-300 rounded-none p-0 justify-start gap-0 flex-wrap">
        <TabsTrigger value="overview" className={tabTriggerClass}>
          Overview
        </TabsTrigger>
        <TabsTrigger value="rfqs" className={tabTriggerClass}>
          RFQ
        </TabsTrigger>
        <TabsTrigger value="quotations" className={tabTriggerClass}>
          Quotation
        </TabsTrigger>
        <TabsTrigger value="sales-orders" className={tabTriggerClass}>
          <span className="hidden sm:inline">Sales Order</span>
          <span className="sm:hidden">Order</span>
        </TabsTrigger>
        <TabsTrigger value="products" className={tabTriggerClass}>
          Product
        </TabsTrigger>
        <TabsTrigger value="product-costs" className={tabTriggerClass}>
          <span className="hidden sm:inline">Product Cost</span>
          <span className="sm:hidden">Cost</span>
        </TabsTrigger>
        <TabsTrigger value="purchase-orders" className={tabTriggerClass}>
          <span className="hidden sm:inline">Purchase Order</span>
          <span className="sm:hidden">PO</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-3">
        <OverviewTab project={project} customer={customer} projectId={projectId} documents={documents} />
      </TabsContent>
      <TabsContent value="rfqs" className="mt-3">
        <RFQsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="quotations" className="mt-3">
        <QuotationsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="sales-orders" className="mt-3">
        <SalesOrdersTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="products" className="mt-3">
        <ProductsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="product-costs" className="mt-3">
        <ProductCostTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="purchase-orders" className="mt-3">
        <PurchaseOrdersTab projectId={projectId} />
      </TabsContent>
    </Tabs>
  )
}
