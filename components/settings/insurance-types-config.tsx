"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., ALL_RISKS, WPA" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., All Risks" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 一切险" },
  { key: "coverage", label: "Coverage", type: "text", placeholder: "e.g., Full Coverage" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the insurance type" },
]

export function InsuranceTypesConfig() {
  return (
    <ConfigTableTemplate
      title="Insurance Types Configuration"
      description="Manage cargo insurance types and coverage options."
      tableName="insurance_types"
      fields={fields}
      searchFields={["code", "name", "name_cn", "coverage"]}
    />
  )
}
