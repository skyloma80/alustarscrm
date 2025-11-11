"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., CI, PL" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Commercial Invoice" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 商业发票" },
  { key: "required", label: "Required", type: "boolean", placeholder: "Is this document required?" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the document" },
]

export function CustomsDocumentsConfig() {
  return (
    <ConfigTableTemplate
      title="Customs Documents Configuration"
      description="Manage customs clearance document types."
      tableName="customs_documents"
      fields={fields}
      searchFields={["code", "name", "name_cn"]}
    />
  )
}
