import { notFound } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Pencil, Package, Image as ImageIcon, FileText, Download, ExternalLink, FolderOpen } from "lucide-react"
import Link from "next/link"
import { ViewFilesButton } from "@/components/products/view-files-button"

type Product = {
  id: string
  sku: string
  part_number: string | null
  name: string
  name_cn: string | null
  description: string | null
  description_cn: string | null
  category_id: string | null
  supplier_id: string | null
  unit: string
  moq: number
  price_with_tax: number | null
  price_without_tax: number | null
  tax_refund_rate: number | null
  currency: string
  hs_code: string | null
  packaging_info: string | null
  weight: number | null
  volume: number | null
  status: string
  notes: string | null
  images: string[] | null
  attachments: string[] | null
  created_at: string
  updated_at: string
}

type Supplier = {
  id: string
  name: string
  supplier_number: string
}

type Category = {
  id: string
  name: string
}

async function loadProduct(id: string) {
  const supabase = await createClient()

  const { data: product, error } = await supabase
    .from("products")
    .select(`
      *,
      products_projects!inner (
        projects!inner (
          name,
          customers!inner (
            name
          )
        )
      )
    `)
    .eq("id", id)
    .single()

  if (error || !product) {
    return { product: null, supplier: null, category: null }
  }

  // Load supplier if exists
  let supplier = null
  if (product.supplier_id) {
    const { data } = await supabase
      .from("suppliers")
      .select("id, name, supplier_number")
      .eq("id", product.supplier_id)
      .single<Supplier>()
    supplier = data
  }

  // Load category if exists
  let category = null
  if (product.category_id) {
    const { data } = await supabase
      .from("product_categories")
      .select("id, name")
      .eq("id", product.category_id)
      .single<Category>()
    category = data
  }

  return { product, supplier, category }
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { product, supplier, category } = await loadProduct(id)

  if (!product) return notFound()

  const formatPrice = (price: number | null, currency: string) => {
    if (price === null) return "—"
    const currencySymbol = currency === "USD" ? "$" : currency === "CNY" ? "¥" : currency
    return `${currencySymbol}${price.toLocaleString()}`
  }

  return (
    <MainLayout>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <Package className="h-8 w-8 text-muted-foreground" />
                <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
                  {product.name}
                </h1>
              </div>
              {product.name_cn && (
                <p className="text-lg text-muted-foreground mb-2">{product.name_cn}</p>
              )}
              <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="font-mono">{product.sku}</span>
                {product.part_number && (
                  <span>Part #: {product.part_number}</span>
                )}
                <span
                  className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                    product.status === "Active"
                      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
                      : product.status === "Inactive"
                      ? "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200"
                      : "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200"
                  }`}
                >
                  {product.status}
                </span>
              </div>
            </div>
            <div className="shrink-0 flex gap-2">
              <ViewFilesButton
                productName={product.name}
                projectName={(product as any).products_projects?.[0]?.projects?.name}
                customerName={(product as any).products_projects?.[0]?.projects?.customers?.name}
              />
              <Link href={`/products/${product.id}/edit`}>
                <Button className="flex items-center gap-2">
                  <Pencil className="h-4 w-4" />
                  Edit Product
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {supplier && (
                  <div>
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      Supplier
                    </div>
                    <Link
                      href={`/suppliers/${supplier.id}`}
                      className="text-foreground hover:underline"
                    >
                      {supplier.name} ({supplier.supplier_number})
                    </Link>
                  </div>
                )}
                {category && (
                  <div>
                    <div className="text-sm font-medium text-muted-foreground mb-1">
                      Category
                    </div>
                    <div className="text-foreground">{category.name}</div>
                  </div>
                )}
              </div>

              {product.description && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Description
                  </div>
                  <div className="text-foreground whitespace-pre-wrap">
                    {product.description}
                  </div>
                </div>
              )}

              {product.description_cn && (
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Description (Chinese)
                  </div>
                  <div className="text-foreground whitespace-pre-wrap">
                    {product.description_cn}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pricing & Inventory */}
          <Card>
            <CardHeader>
              <CardTitle>Pricing & Inventory</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Price (With Tax)
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    {formatPrice(product.price_with_tax, product.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Price (Without Tax)
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    {formatPrice(product.price_without_tax, product.currency)}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Tax Refund Rate
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    {product.tax_refund_rate ? `${product.tax_refund_rate}%` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    MOQ
                  </div>
                  <div className="text-2xl font-bold text-foreground">
                    {product.moq} {product.unit}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Shipping & Logistics */}
          <Card>
            <CardHeader>
              <CardTitle>Shipping & Logistics</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Weight
                  </div>
                  <div className="text-foreground">
                    {product.weight ? `${product.weight} kg` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Volume
                  </div>
                  <div className="text-foreground">
                    {product.volume ? `${product.volume} m³` : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    HS Code
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-foreground font-mono">
                      {product.hs_code || "—"}
                    </span>
                    <a
                      href={`https://www.hsbianma.com/search?keywords=${encodeURIComponent(product.name_cn || product.name)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:text-primary/80 transition-colors"
                      title={`查询: ${product.name_cn || product.name}`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  </div>
                </div>
              </div>

              {product.packaging_info && (
                <div className="mt-4">
                  <div className="text-sm font-medium text-muted-foreground mb-1">
                    Packaging Information
                  </div>
                  <div className="text-foreground whitespace-pre-wrap">
                    {product.packaging_info}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Product Images */}
          {product.images && product.images.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-5 w-5" />
                  Product Images
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {product.images.map((url, index) => (
                    <a
                      key={index}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative aspect-square overflow-hidden rounded-lg border hover:border-primary transition-colors"
                    >
                      <img
                        src={url}
                        alt={`${product.name} - Image ${index + 1}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                    </a>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Product Documents */}
          {product.attachments && product.attachments.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Product Documents
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {product.attachments.map((url, index) => {
                    const fileName = url.split('/').pop() || `Document ${index + 1}`
                    return (
                      <a
                        key={index}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <span className="text-sm font-medium group-hover:text-primary transition-colors">
                            {fileName}
                          </span>
                        </div>
                        <Download className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </a>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Additional Information */}
          {product.notes && (
            <Card>
              <CardHeader>
                <CardTitle>Notes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-foreground whitespace-pre-wrap">
                  {product.notes}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </MainLayout>
  )
}
