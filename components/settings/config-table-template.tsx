"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Search, Plus, Edit, Trash2, Check, X } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

export interface ConfigField {
  key: string
  label: string
  type: "text" | "number" | "boolean" | "textarea"
  required?: boolean
  placeholder?: string
}

export interface ConfigTableProps {
  title: string
  description: string
  tableName: string
  fields: ConfigField[]
  searchFields?: string[]
}

// Generate UUID v4 - fallback for browsers that don't support crypto.randomUUID()
function generateUUID(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  // Fallback implementation
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0
    const v = c === 'x' ? r : (r & 0x3 | 0x8)
    return v.toString(16)
  })
}

export function ConfigTableTemplate({
  title,
  description,
  tableName,
  fields,
  searchFields = ["name", "code"],
}: ConfigTableProps) {
  const supabase = createClient()
  const { toast } = useToast()

  const [data, setData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<any>(null)
  const [formData, setFormData] = useState<any>({})

  useEffect(() => {
    loadData()
  }, [searchTerm])

  const loadData = async () => {
    setLoading(true)
    try {
      let query = supabase.from(tableName).select("*").order("sort_order", { ascending: true })

      if (searchTerm) {
        const conditions = searchFields.map((field) => `${field}.ilike.%${searchTerm}%`).join(",")
        query = query.or(conditions)
      }

      const { data: results, error } = await query

      if (error) {
        console.error("Supabase select error:", error)
        throw error
      }

      setData(results || [])
    } catch (error: any) {
      console.error("Error loading data:", error)
      
      const errorMessage = error?.message || error?.error_description || error?.hint || "Failed to load data"
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingItem(null)
    setFormData({
      is_active: true,
      sort_order: 0,
    })
    setIsDialogOpen(true)
  }

  const handleEdit = (item: any) => {
    setEditingItem(item)
    setFormData({ ...item })
    setIsDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this item?")) return

    try {
      const { error } = await supabase.from(tableName).delete().eq("id", id)

      if (error) {
        console.error("Supabase delete error:", error)
        throw error
      }

      toast({
        title: "Success",
        description: "Item deleted successfully",
      })

      loadData()
    } catch (error: any) {
      console.error("Error deleting item:", error)
      
      const errorMessage = error?.message || error?.error_description || error?.hint || "Failed to delete item"
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    try {
      if (editingItem) {
        // Update existing item
        const { error } = await supabase
          .from(tableName)
          .update({ ...formData, updated_at: new Date().toISOString() })
          .eq("id", editingItem.id)

        if (error) {
          console.error("Supabase update error:", error)
          throw error
        }

        toast({
          title: "Success",
          description: "Item updated successfully",
        })
      } else {
        // Create new item - ensure all required fields are present
        // Generate UUID for id field
        const id = generateUUID()
        
        const dataToInsert = {
          ...formData,
          id,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
        
        console.log("Inserting data:", dataToInsert)
        const { error, data } = await supabase.from(tableName).insert([dataToInsert]).select()

        if (error) {
          console.error("Supabase insert error:", error)
          throw error
        }

        console.log("Insert successful:", data)
        toast({
          title: "Success",
          description: "Item created successfully",
        })
      }

      setIsDialogOpen(false)
      loadData()
    } catch (error: any) {
      console.error("Error saving item:", error)
      
      // Extract detailed error message
      let errorMessage = "Failed to save item"
      
      if (error?.message) {
        errorMessage = error.message
      } else if (error?.error_description) {
        errorMessage = error.error_description
      } else if (error?.hint) {
        errorMessage = error.hint
      } else if (typeof error === "string") {
        errorMessage = error
      } else if (error?.details) {
        errorMessage = error.details
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      })
    }
  }

  const handleInputChange = (key: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [key]: value }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-border bg-card shadow-sm">
        <div className="border-b border-border p-6">
          <h2 className="text-lg font-semibold text-foreground">{title}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border p-4">
          <div className="relative w-full max-w-sm">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
              <Search className="h-4 w-4 text-muted-foreground" />
            </div>
            <Input
              className="w-full pl-10 h-10 bg-background"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Button onClick={handleCreate} className="flex h-10 items-center gap-2">
            <Plus className="h-4 w-4" />
            <span>Add New</span>
          </Button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto relative">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                {fields
                  .filter((field) => field.key !== 'description')
                  .map((field) => (
                    <TableHead
                      key={field.key}
                      className="px-6 py-3 text-xs font-medium uppercase text-muted-foreground"
                    >
                      {field.label}
                    </TableHead>
                  ))}
                <TableHead className="px-6 py-3 text-xs font-medium uppercase text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="px-6 py-3 text-xs font-medium uppercase text-muted-foreground text-right sticky right-0 bg-muted/50 shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.1)]">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={fields.filter(f => f.key !== 'description').length + 2} className="px-6 py-4 text-center">
                    Loading...
                  </TableCell>
                </TableRow>
              ) : data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={fields.filter(f => f.key !== 'description').length + 2} className="px-6 py-4 text-center">
                    No data found
                  </TableCell>
                </TableRow>
              ) : (
                data.map((row) => (
                  <TableRow key={row.id} className="hover:bg-muted/50">
                    {fields
                      .filter((field) => field.key !== 'description')
                      .map((field) => (
                        <TableCell key={field.key} className="px-6 py-4">
                          {field.type === "boolean" ? (
                            row[field.key] ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <X className="h-4 w-4 text-red-600" />
                            )
                          ) : (
                            row[field.key] || "-"
                          )}
                        </TableCell>
                      ))}
                    <TableCell className="px-6 py-4">
                      <Badge
                        variant={row.is_active ? "default" : "secondary"}
                        className={row.is_active ? "bg-green-100 text-green-800" : ""}
                      >
                        {row.is_active ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="px-6 py-4 sticky right-0 bg-card shadow-[-4px_0_8px_-4px_rgba(0,0,0,0.1)]">
                      <div className="flex gap-2 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEdit(row)}
                          title="Edit"
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(row.id)}
                          title="Delete"
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingItem ? "Edit Item" : "Create New Item"}</DialogTitle>
            <DialogDescription>
              {editingItem ? "Update the item details below." : "Fill in the details below to create a new item."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit}>
            <div className="grid gap-4 py-4">
              {fields.map((field) => (
                <div key={field.key} className="grid gap-2">
                  <Label htmlFor={field.key}>
                    {field.label} {field.required && <span className="text-destructive">*</span>}
                  </Label>
                  {field.type === "textarea" ? (
                    <textarea
                      id={field.key}
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      placeholder={field.placeholder}
                      value={formData[field.key] || ""}
                      onChange={(e) => handleInputChange(field.key, e.target.value)}
                      required={field.required}
                    />
                  ) : field.type === "boolean" ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id={field.key}
                        checked={formData[field.key] || false}
                        onChange={(e) => handleInputChange(field.key, e.target.checked)}
                        className="h-4 w-4 rounded border-input"
                      />
                      <Label htmlFor={field.key} className="font-normal">
                        {field.placeholder || "Enable"}
                      </Label>
                    </div>
                  ) : (
                    <Input
                      id={field.key}
                      type={field.type}
                      placeholder={field.placeholder}
                      value={formData[field.key] || ""}
                      onChange={(e) =>
                        handleInputChange(
                          field.key,
                          field.type === "number" ? parseFloat(e.target.value) : e.target.value
                        )
                      }
                      required={field.required}
                    />
                  )}
                </div>
              ))}

              {/* Common Fields */}
              <div className="grid gap-2">
                <Label htmlFor="is_active">Status</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={formData.is_active || false}
                    onChange={(e) => handleInputChange("is_active", e.target.checked)}
                    className="h-4 w-4 rounded border-input"
                  />
                  <Label htmlFor="is_active" className="font-normal">
                    Active
                  </Label>
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="sort_order">Sort Order</Label>
                <Input
                  id="sort_order"
                  type="number"
                  placeholder="0"
                  value={formData.sort_order || 0}
                  onChange={(e) => handleInputChange("sort_order", parseInt(e.target.value))}
                />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingItem ? "Update" : "Create"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
