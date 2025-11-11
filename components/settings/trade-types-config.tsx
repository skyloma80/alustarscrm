"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., GENERAL, PROCESSING" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., General Trade" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 一般贸易" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the trade type" },
]

export function TradeTypesConfig() {
  return (
    <ConfigTableTemplate
      title="Trade Types Configuration"
      description="Manage trade types and customs declaration categories."
      tableName="trade_types"
      fields={fields}
      searchFields={["code", "name", "name_cn"]}
    />
  )
}
