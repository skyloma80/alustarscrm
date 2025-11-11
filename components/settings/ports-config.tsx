"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., CNSHA" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Shanghai Port" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 上海港" },
  { key: "country", label: "Country (EN)", type: "text", required: true, placeholder: "e.g., China" },
  { key: "country_cn", label: "Country (CN)", type: "text", required: true, placeholder: "e.g., 中国" },
  { key: "city", label: "City", type: "text", placeholder: "e.g., Shanghai" },
  { key: "type", label: "Port Type", type: "text", required: true, placeholder: "e.g., Seaport, Airport" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Additional information about the port" },
]

export function PortsConfig() {
  return (
    <ConfigTableTemplate
      title="Port Configuration"
      description="Manage port information for international shipping."
      tableName="ports"
      fields={fields}
      searchFields={["code", "name", "name_cn", "city"]}
    />
  )
}
