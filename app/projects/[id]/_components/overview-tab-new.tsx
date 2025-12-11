"use client"

import { FolderOpen, ExternalLink } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"

type Project = {
  id: string
  project_number: string
  name: string
  customer_id: string
  customer_name: string
  expected_close_date: string | null
  notes: string | null
}

type Customer = {
  id: string
  name: string
  email: string | null
  phone: string | null
  primary_contact: string | null
} | null

type OverviewTabProps = {
  project: Project
  customer: Customer
  projectId: string
}

export default function OverviewTab({ project, customer, projectId }: OverviewTabProps) {
  const router = useRouter()

  // Navigate to disk folder for this project
  const handleOpenDiskFolder = () => {
    // Encode customer name and project name for URL
    const customerName = customer?.name || 'Unknown'
    const projectName = project.name
    
    // Navigate to disk with pre-selected path
    // The disk component will handle creating/navigating to the folder
    router.push(`/disk?path=${encodeURIComponent(`${customerName}/${projectName}`)}`)
  }

  return (
    <div className="space-y-4">
      {/* Project Information and Customer Information */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Project Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                <div>
                  <div className="text-xs text-muted-foreground">Project Number</div>
                  <div className="mt-1 font-medium">{project.project_number}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Expected Close Date</div>
                  <div className="mt-1">
                    {project.expected_close_date ? new Date(project.expected_close_date).toLocaleDateString() : "—"}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Project Description</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm leading-6 text-muted-foreground whitespace-pre-line">
                {project.notes || "No description"}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Customer Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2.5">
                <div>
                  <div className="text-xs text-muted-foreground">Company Name</div>
                  <div className="mt-1 font-medium">{customer?.name || "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Primary Contact</div>
                  <div className="mt-1">{customer?.primary_contact || "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Email</div>
                  <div className="mt-1">{customer?.email || "—"}</div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground">Phone</div>
                  <div className="mt-1">{customer?.phone || "—"}</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Project Files Button */}
          <Card>
            <CardHeader>
              <CardTitle>Project Files</CardTitle>
            </CardHeader>
            <CardContent>
              <Button 
                onClick={handleOpenDiskFolder}
                className="w-full"
                variant="outline"
              >
                <FolderOpen className="h-4 w-4 mr-2" />
                Open in Disk
              </Button>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                Files are stored in: {customer?.name}/{project.name}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
