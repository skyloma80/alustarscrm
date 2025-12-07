"use client"

import { SHIPPING_METHODS } from "@/lib/constants/trade-standards"
import { ConstantsConfigTemplate } from "./constants-config-template"
import { Badge } from "@/components/ui/badge"

export function ShippingMethodsConfig() {
  return (
    <ConstantsConfigTemplate
      title="Shipping Methods Configuration"
      description="Standard shipping and transportation methods - 标准运输方式"
      data={SHIPPING_METHODS}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name (EN)' },
        { key: 'name_cn', label: 'Name (CN)' },
        { 
          key: 'type', 
          label: 'Type',
          render: (value) => {
            const colors: Record<string, string> = {
              sea: 'default',
              air: 'secondary',
              land: 'outline',
              courier: 'secondary'
            }
            return <Badge variant={colors[value] as any}>{value}</Badge>
          }
        },
      ]}
    />
  )
}
