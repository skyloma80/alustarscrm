"use client"

import { INSURANCE_TYPES } from "@/lib/constants/trade-standards"
import { ConstantsConfigTemplate } from "./constants-config-template"

export function InsuranceTypesConfig() {
  return (
    <ConstantsConfigTemplate
      title="Insurance Types Configuration"
      description="Standard cargo insurance types and coverage options - 标准保险类型"
      data={INSURANCE_TYPES}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name (EN)' },
        { key: 'name_cn', label: 'Name (CN)' },
        { key: 'coverage', label: 'Coverage' },
      ]}
    />
  )
}
