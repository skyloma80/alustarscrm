"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., CARTON, PALLET" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Carton Box" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 纸箱" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the packing type" },
]

export function PackingTypesConfig() {
  return (
    <ConfigTableTemplate
      title="Packing Types Configuration"
      description="Manage packing and packaging types."
      tableName="packing_types"
      fields={fields}
      searchFields={["code", "name", "name_cn"]}
    />
  )
}
