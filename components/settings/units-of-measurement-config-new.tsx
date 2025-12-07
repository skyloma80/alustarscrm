"use client"

import { UNITS_OF_MEASUREMENT } from "@/lib/constants/trade-standards"
import { ConstantsConfigTemplate } from "./constants-config-template"
import { Badge } from "@/components/ui/badge"

export function UnitsOfMeasurementConfig() {
  return (
    <ConstantsConfigTemplate
      title="Units of Measurement Configuration"
      description="Standard measurement units for products and shipping - 标准计量单位"
      data={UNITS_OF_MEASUREMENT}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name (EN)' },
        { key: 'name_cn', label: 'Name (CN)' },
        { 
          key: 'type', 
          label: 'Type',
          render: (value) => {
            const colors: Record<string, string> = {
              quantity: 'default',
              weight: 'secondary',
              length: 'outline',
              area: 'secondary',
              volume: 'default'
            }
            return <Badge variant={colors[value] as any}>{value}</Badge>
          }
        },
      ]}
    />
  )
}
