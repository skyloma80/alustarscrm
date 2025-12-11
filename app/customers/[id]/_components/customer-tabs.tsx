'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import OverviewTab from "./overview-tab"
import ProjectsTab from "./projects-tab"

type CustomerTabsProps = {
  customerId: string
  customer: any
  contacts: any[]
}

export default function CustomerTabs({ customerId, customer, contacts }: CustomerTabsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const currentTab = searchParams?.get('tab') || 'overview'

  const handleTabChange = (value: string) => {
    const params = new URLSearchParams(searchParams?.toString() || '')
    params.set('tab', value)
    router.push(`?${params.toString()}`, { scroll: false })
  }

  return (
    <Tabs value={currentTab} onValueChange={handleTabChange} className="w-full">
      <TabsList className="w-full h-auto bg-transparent border-b-2 border-gray-300 rounded-none p-0 justify-start gap-0">
        <TabsTrigger 
          value="overview"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Overview
        </TabsTrigger>
        <TabsTrigger 
          value="projects"
          className="rounded-none border-b-[3px] border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none px-4 py-3 text-base font-semibold text-gray-700 data-[state=active]:text-primary"
        >
          Projects
        </TabsTrigger>
      </TabsList>

      <TabsContent value="overview" className="mt-6">
        <OverviewTab customer={customer} contacts={contacts} />
      </TabsContent>
      
      <TabsContent value="projects" className="mt-6">
        {currentTab === 'projects' && <ProjectsTab customerId={customerId} customer={customer} />}
      </TabsContent>
    </Tabs>
  )
}
