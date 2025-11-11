"use client"

import { useState } from "react"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { 
  Settings as SettingsIcon,
  Anchor,
  FileText,
  Ship,
  CreditCard,
  Package,
  Container,
  Award,
  Briefcase,
  Ruler,
  Shield,
  Truck,
  FileCheck
} from "lucide-react"
import { PortsConfig } from "@/components/settings/ports-config"
import { IncotermsConfig } from "@/components/settings/incoterms-config"
import { ShippingMethodsConfig } from "@/components/settings/shipping-methods-config"
import { PaymentTermsConfig } from "@/components/settings/payment-terms-config"
import { PackingTypesConfig } from "@/components/settings/packing-types-config"
import { ContainerTypesConfig } from "@/components/settings/container-types-config"
import { CertificationsConfig } from "@/components/settings/certifications-config"
import { TradeTypesConfig } from "@/components/settings/trade-types-config"
import { UnitsOfMeasurementConfig } from "@/components/settings/units-of-measurement-config"
import { InsuranceTypesConfig } from "@/components/settings/insurance-types-config"
import { ShippingLinesConfig } from "@/components/settings/shipping-lines-config"
import { CustomsDocumentsConfig } from "@/components/settings/customs-documents-config"

type ConfigSection = 
  | "ports"
  | "incoterms"
  | "shipping-methods"
  | "payment-terms"
  | "packing-types"
  | "container-types"
  | "certifications"
  | "trade-types"
  | "units"
  | "insurance-types"
  | "shipping-lines"
  | "customs-documents"

interface NavItem {
  id: ConfigSection
  label: string
  icon: any
}

const NAV_ITEMS: NavItem[] = [
  { id: "ports", label: "Ports", icon: Anchor },
  { id: "incoterms", label: "Incoterms", icon: FileText },
  { id: "shipping-methods", label: "Shipping Methods", icon: Ship },
  { id: "payment-terms", label: "Payment Terms", icon: CreditCard },
  { id: "packing-types", label: "Packing Types", icon: Package },
  { id: "container-types", label: "Container Types", icon: Container },
  { id: "certifications", label: "Certifications", icon: Award },
  { id: "trade-types", label: "Trade Types", icon: Briefcase },
  { id: "units", label: "Units of Measurement", icon: Ruler },
  { id: "insurance-types", label: "Insurance Types", icon: Shield },
  { id: "shipping-lines", label: "Shipping Lines", icon: Truck },
  { id: "customs-documents", label: "Customs Documents", icon: FileCheck },
]

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState<ConfigSection>("ports")

  const renderContent = () => {
    switch (activeSection) {
      case "ports":
        return <PortsConfig />
      case "incoterms":
        return <IncotermsConfig />
      case "shipping-methods":
        return <ShippingMethodsConfig />
      case "payment-terms":
        return <PaymentTermsConfig />
      case "packing-types":
        return <PackingTypesConfig />
      case "container-types":
        return <ContainerTypesConfig />
      case "certifications":
        return <CertificationsConfig />
      case "trade-types":
        return <TradeTypesConfig />
      case "units":
        return <UnitsOfMeasurementConfig />
      case "insurance-types":
        return <InsuranceTypesConfig />
      case "shipping-lines":
        return <ShippingLinesConfig />
      case "customs-documents":
        return <CustomsDocumentsConfig />
      default:
        return <PortsConfig />
    }
  }

  return (
    <MainLayout>
      <div className="p-8">
        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-foreground">
            Configuration Management
          </h1>
          <p className="mt-1 text-muted-foreground">
            Manage foreign trade basic data and system configurations.
          </p>
        </div>

        {/* Layout with Sidebar and Content */}
        <div className="flex flex-col gap-8 md:flex-row">
          {/* Sidebar Navigation */}
          <aside className="w-full md:w-1/4 lg:w-1/5">
            <nav className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon
                const isActive = activeSection === item.id
                
                return (
                  <Button
                    key={item.id}
                    variant={isActive ? "secondary" : "ghost"}
                    className={`justify-start gap-3 ${
                      isActive
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-muted-foreground hover:bg-muted"
                    }`}
                    onClick={() => setActiveSection(item.id)}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Button>
                )
              })}
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="w-full md:w-3/4 lg:w-4/5">
            <div className="max-w-4xl">{renderContent()}</div>
          </div>
        </div>
      </div>
    </MainLayout>
  )
}
