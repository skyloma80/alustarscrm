"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { 
  Anchor,
  CreditCard,
  Award,
  Truck
} from "lucide-react"
import { PortsConfig } from "@/components/settings/ports-config"
import { PaymentTermsConfig } from "@/components/settings/payment-terms-config"
import { CertificationsConfig } from "@/components/settings/certifications-config"
import { ShippingLinesConfig } from "@/components/settings/shipping-lines-config"

type ConfigSection = "ports" | "payment-terms" | "certifications" | "shipping-lines"

interface NavItem {
  id: ConfigSection
  label: string
  icon: any
}

const NAV_ITEMS: NavItem[] = [
  { id: "ports", label: "港口", icon: Anchor },
  { id: "payment-terms", label: "支付条款", icon: CreditCard },
  { id: "certifications", label: "认证", icon: Award },
  { id: "shipping-lines", label: "船运公司", icon: Truck },
]

export function BasicConfigTab() {
  const [activeSection, setActiveSection] = useState<ConfigSection>("ports")

  const renderContent = () => {
    switch (activeSection) {
      case "ports":
        return <PortsConfig />
      case "payment-terms":
        return <PaymentTermsConfig />
      case "certifications":
        return <CertificationsConfig />
      case "shipping-lines":
        return <ShippingLinesConfig />
      default:
        return <PortsConfig />
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h3 className="text-lg font-semibold">基础数据配置</h3>
        <p className="text-sm text-muted-foreground mt-1">
          管理港口、支付条款、认证和船运公司等基础数据
        </p>
        <p className="text-xs text-muted-foreground mt-2">
          💡 <strong>提示：</strong>其他标准配置项（贸易术语、运输方式、包装类型等）已改为国际标准常量，无需配置
        </p>
      </div>

      <div className="flex flex-col gap-6 md:flex-row">
        {/* Sidebar Navigation */}
        <aside className="w-full md:w-1/4">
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
        <div className="w-full md:w-3/4">
          {renderContent()}
        </div>
      </div>
    </div>
  )
}
