import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { MainLayout } from "@/components/layout/main-layout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { Suspense } from "react"
import { ProjectTabs } from "./_components/project-tabs"
import { DiskButton } from "./_components/disk-button"

type Project = {
  id: string
  project_number: string
  name: string
  customer_id: string
  customer_name: string
  status: string | null
  stage: string | null
  probability: number | null
  expected_close_date: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

type Customer = {
  id: string
  name: string
  email: string | null
  phone: string | null
  primary_contact: string | null
}

function formatSize(bytes: number): string {
  if (!bytes || bytes < 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  const value = bytes / Math.pow(1024, i)
  return `${value.toFixed(value >= 10 || i === 0 ? 0 : 1)} ${units[i]}`
}

async function loadData(id: string) {
  const supabase = await createClient()

  const { data: project, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single<Project>()

  if (error || !project) return { project: null, customer: null }

  const { data: customer } = await supabase
    .from("customers")
    .select("id,name,email,phone,primary_contact")
    .eq("id", project.customer_id)
    .single<Customer>()

  // Documents are now loaded directly from Storage in the component

  return { project, customer: customer || null }
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { project, customer } = await loadData(id)
  if (!project) return notFound()

  const statusText = project.status || "Unknown"

  return (
    <MainLayout>
      <div className="p-4 sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold">{project.name}</h1>
              <Badge variant="secondary">{statusText}</Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Track and manage all details related to this project.
            </p>
          </div>
          <div className="shrink-0 flex gap-2">
            <DiskButton 
              customerName={project.customer_name || customer?.name || 'Unknown'}
              projectName={project.name}
            />
            <Link href={`/projects/${project.id}/edit`}>
              <Button size="sm">Edit</Button>
            </Link>
          </div>
        </div>

        {/* Tabs */}
        <Suspense fallback={<div>Loading...</div>}>
          <ProjectTabs 
            projectId={project.id}
            project={project}
            customer={customer}
          />
        </Suspense>
      </div>
    </MainLayout>
  )
}


