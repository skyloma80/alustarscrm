import { MainLayout } from "@/components/layout/main-layout"
import { ProductForm } from "@/components/forms/product-form"
import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default async function NewProductPage({
  searchParams,
}: {
  searchParams: Promise<{ supplier_id?: string; project_id?: string }>
}) {
  const supabase = await createClient()
  const params = await searchParams

  // Get supplier info if supplier_id is provided
  let supplier = null
  if (params.supplier_id) {
    const { data } = await supabase
      .from("suppliers")
      .select("id, name, supplier_number")
      .eq("id", params.supplier_id)
      .single()
    supplier = data
  }

  // Get project info if project_id is provided
  let project = null
  if (params.project_id) {
    const { data } = await supabase
      .from("projects")
      .select("id, project_number, name")
      .eq("id", params.project_id)
      .single()
    project = data
  }

  // Get product categories for the form
  const { data: categories } = await supabase
    .from("product_categories")
    .select("id, name")
    .order("name")

  // Get units of measurement
  const { data: units } = await supabase
    .from("units_of_measurement")
    .select("code, name")
    .order("name")

  // Determine back link based on context
  const backLink = params.project_id 
    ? `/projects/${params.project_id}?tab=products`
    : '/products'
  
  const backText = params.project_id
    ? 'Back to Project'
    : 'Back to Products'

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Back button and title */}
        <div className="mb-6">
          <Link href={backLink}>
            <Button variant="ghost" size="sm" className="mb-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              {backText}
            </Button>
          </Link>
          
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground mb-2">
            Create New Product
          </h1>
          {project && (
            <p className="text-muted-foreground mb-2">
              For Project: <span className="font-medium">{project.name}</span> ({project.project_number})
            </p>
          )}
          {supplier && (
            <p className="text-muted-foreground">
              For Supplier: <span className="font-medium">{supplier.name}</span> ({supplier.supplier_number})
            </p>
          )}
        </div>

        <ProductForm
          categories={categories || []}
          units={units || []}
          defaultSupplierId={params.supplier_id}
          defaultProjectId={params.project_id}
        />
      </div>
    </MainLayout>
  )
}
