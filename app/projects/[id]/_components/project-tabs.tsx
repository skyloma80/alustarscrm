'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import OverviewTab from "./overview-tab"
import TasksTab from "./tasks-tab"
import DocumentsTab, { type ProjectDocument } from "./documents-tab"
import FinancialsTab from "./financials-tab"
import ProductsTab from "./products-tab"
import ProductCostTab from "./product-cost-tab"
import RFQsTab from "./rfqs-tab"
import PurchaseOrdersTab from "./purchase-orders-tab"
import QuotationsTab from "./quotations-tab"

type ProjectTabsProps = {
  projectId: string
  project: any
  customer: any
  documents: ProjectDocument[]
}

export function ProjectTabs({ projectId, project, customer, documents }: ProjectTabsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentTab = searchParams.get('tab') || 'overview'

  const handleTabChange = (value: string) => {
    // 更新URL参数
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', value)
    router.push(`?${params.toString()}`, { scroll: false })
  }

  return (
    <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
      <TabsList>
        <TabsTrigger value="overview">Overview</TabsTrigger>
        <TabsTrigger value="rfqs">Request for Quotation</TabsTrigger>
        <TabsTrigger value="quotations">Quotation</TabsTrigger>
        <TabsTrigger value="products">Product</TabsTrigger>
        <TabsTrigger value="product-costs">产品单价</TabsTrigger>
        <TabsTrigger value="purchase-orders">Purchase Order</TabsTrigger>
        <TabsTrigger value="tasks">Task</TabsTrigger>
        <TabsTrigger value="documents">Document</TabsTrigger>
        <TabsTrigger value="financials">Financial</TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-6">
        <OverviewTab project={project} customer={customer} />
      </TabsContent>
      <TabsContent value="rfqs" className="mt-6">
        <RFQsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="quotations" className="mt-6">
        <QuotationsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="products" className="mt-6">
        <ProductsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="product-costs" className="mt-6">
        <ProductCostTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="purchase-orders" className="mt-6">
        <PurchaseOrdersTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="tasks" className="mt-6">
        <TasksTab />
      </TabsContent>
      <TabsContent value="documents" className="mt-6">
        <DocumentsTab projectId={projectId} documents={documents} />
      </TabsContent>
      <TabsContent value="financials" className="mt-6">
        <FinancialsTab />
      </TabsContent>
    </Tabs>
  )
}
