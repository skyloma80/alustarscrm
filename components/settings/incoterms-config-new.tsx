"use client"

import { INCOTERMS } from "@/lib/constants/trade-standards"
import { ConstantsConfigTemplate } from "./constants-config-template"

export function IncotermsConfig() {
  return (
    <ConstantsConfigTemplate
      title="Incoterms Configuration"
      description="International Commercial Terms (Incoterms) 2020 - 国际贸易术语"
      data={INCOTERMS}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name (EN)' },
        { key: 'name_cn', label: 'Name (CN)' },
        { key: 'version', label: 'Version' },
      ]}
    />
  )
}
