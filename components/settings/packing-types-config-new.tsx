"use client"

import { PACKING_TYPES } from "@/lib/constants/trade-standards"
import { ConstantsConfigTemplate } from "./constants-config-template"

export function PackingTypesConfig() {
  return (
    <ConstantsConfigTemplate
      title="Packing Types Configuration"
      description="Standard packing and packaging types - 标准包装类型"
      data={PACKING_TYPES}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name (EN)' },
        { key: 'name_cn', label: 'Name (CN)' },
      ]}
    />
  )
}
