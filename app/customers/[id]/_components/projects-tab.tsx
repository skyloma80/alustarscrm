'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Plus, FolderKanban, Eye } from 'lucide-react'
import { format } from 'date-fns'
import Link from 'next/link'

type Project = {
  id: string
  project_number: string
  name: string
  status: string
  created_at: string
  budget?: number
  currency?: string
}

interface ProjectsTabProps {
  customerId: string
}

export default function ProjectsTab({ customerId }: ProjectsTabProps) {
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [customer, setCustomer] = useState<any>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchProjects()
    fetchCustomer()
  }, [customerId])

  const fetchCustomer = async () => {
    try {
      const { data, error } = await supabase
        .from('customers')
        .select('id, name, customer_number')
        .eq('id', customerId)
        .single()

      if (error) throw error
      setCustomer(data)
    } catch (err) {
      console.error('Error fetching customer:', err)
    }
  }

  const fetchProjects = async () => {
    try {
      setLoading(true)
      setError(null)

      const { data, error: fetchError } = await supabase
        .from('projects')
        .select('*')
        .eq('customer_id', customerId)
        .order('created_at', { ascending: false })

      if (fetchError) throw fetchError

      setProjects(data || [])
    } catch (err: any) {
      console.error('Error fetching projects:', err)
      setError(err.message || 'Failed to load projects')
    } finally {
      setLoading(false)
    }
  }

  const getStatusBadge = (status: string) => {
    const statusColors: Record<string, string> = {
      active: 'bg-green-100 text-green-800 hover:bg-green-100',
      completed: 'bg-blue-100 text-blue-800 hover:bg-blue-100',
      on_hold: 'bg-yellow-100 text-yellow-800 hover:bg-yellow-100',
      cancelled: 'bg-red-100 text-red-800 hover:bg-red-100',
    }

    const statusLabels: Record<string, string> = {
      active: 'Active',
      completed: 'Completed',
      on_hold: 'On Hold',
      cancelled: 'Cancelled',
    }

    const colorClass = statusColors[status?.toLowerCase()] || 'outline'
    const label = statusLabels[status?.toLowerCase()] || status

    return <Badge className={colorClass}>{label}</Badge>
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-destructive">
          {error}
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FolderKanban className="h-5 w-5" />
              <CardTitle>Projects</CardTitle>
              <Badge variant="secondary">{projects.length}</Badge>
            </div>
            {customer && (
              <Link href={`/projects/new?customer_id=${customer.id}`}>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  New Project
                </Button>
              </Link>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {projects.length === 0 ? (
            <div className="text-center py-12">
              <FolderKanban className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">No Projects</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create the first project for this customer
              </p>
              {customer && (
                <Link href={`/projects/new?customer_id=${customer.id}`}>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Project
                  </Button>
                </Link>
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Project Number</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created Date</TableHead>
                  <TableHead className="text-right">Budget</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id}>
                    <TableCell className="font-medium">
                      <Link
                        href={`/projects/${project.id}`}
                        className="hover:underline text-primary"
                      >
                        {project.project_number}
                      </Link>
                    </TableCell>
                    <TableCell>{project.name}</TableCell>
                    <TableCell>{getStatusBadge(project.status)}</TableCell>
                    <TableCell>
                      {format(new Date(project.created_at), 'yyyy-MM-dd')}
                    </TableCell>
                    <TableCell className="text-right">
                      {project.budget 
                        ? `${project.currency || 'USD'} ${project.budget.toLocaleString()}`
                        : '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <Link href={`/projects/${project.id}`}>
                        <Button variant="ghost" size="icon">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
