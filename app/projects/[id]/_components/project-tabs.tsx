'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import OverviewTab from "./overview-tab"
import TasksTab from "./tasks-tab"
import FinancialsTab from "./financials-tab"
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
  const currentTab = searchParams.get('tab') || 'overview'

  const handleTabChange = (value: string) => {
    // 更新URL参数
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', value)
    router.push(`?${params.toString()}`, { scroll: false })
  }

  return (
    <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
      <TabsList className="w-full h-auto bg-transparent border-b-2 border-gray-300 rounded-none p-0 justify-start gap-0 flex-wrap">
        <TabsTrigger 
          value="overview"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Overview
        </TabsTrigger>
        <TabsTrigger 
          value="rfqs"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Request for Quotation
        </TabsTrigger>
        <TabsTrigger 
          value="quotations"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Quotation
        </TabsTrigger>
        <TabsTrigger 
          value="sales-orders"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Sales Order
        </TabsTrigger>
        <TabsTrigger 
          value="products"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Product
        </TabsTrigger>
        <TabsTrigger 
          value="product-costs"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Product Cost
        </TabsTrigger>
        <TabsTrigger 
          value="purchase-orders"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Purchase Order
        </TabsTrigger>
        <TabsTrigger 
          value="tasks"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Task
        </TabsTrigger>
        <TabsTrigger 
          value="financials"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Financial
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-6">
        <OverviewTab project={project} customer={customer} projectId={projectId} documents={documents} />
      </TabsContent>
      <TabsContent value="rfqs" className="mt-6">
        <RFQsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="quotations" className="mt-6">
        <QuotationsTab projectId={projectId} />
      </TabsContent>
      <TabsContent value="sales-orders" className="mt-6">
        <SalesOrdersTab projectId={projectId} />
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
      <TabsContent value="financials" className="mt-6">
        <FinancialsTab />
      </TabsContent>
    </Tabs>
  )
}
