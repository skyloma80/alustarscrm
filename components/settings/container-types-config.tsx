"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., 20GP, 40HQ" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., 20ft General Purpose" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 20英尺普柜" },
  { key: "size", label: "Size", type: "text", placeholder: "e.g., 20ft, 40ft" },
  { key: "capacity", label: "Capacity", type: "text", placeholder: "e.g., 33 CBM" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the container type" },
]

export function ContainerTypesConfig() {
  return (
    <ConfigTableTemplate
      title="Container Types Configuration"
      description="Manage shipping container types and specifications."
      tableName="container_types"
      fields={fields}
      searchFields={["code", "name", "name_cn", "size"]}
    />
  )
}
