"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., FOB, CIF" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Free On Board" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 装运港船上交货" },
  { key: "version", label: "Version", type: "text", placeholder: "e.g., 2020" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Detailed explanation of the Incoterm" },
]

export function IncotermsConfig() {
  return (
    <ConfigTableTemplate
      title="Incoterms Configuration"
      description="Manage international commercial terms (Incoterms) for trade."
      tableName="incoterms"
      fields={fields}
      searchFields={["code", "name", "name_cn"]}
    />
  )
}
