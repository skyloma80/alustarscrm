"use client"

import { TRADE_TYPES } from "@/lib/constants/trade-standards"
import { ConstantsConfigTemplate } from "./constants-config-template"

export function TradeTypesConfig() {
  return (
    <ConstantsConfigTemplate
      title="Trade Types Configuration"
      description="Standard trade types and customs declaration categories - 标准贸易类型"
      data={TRADE_TYPES}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name (EN)' },
        { key: 'name_cn', label: 'Name (CN)' },
      ]}
    />
  )
}
