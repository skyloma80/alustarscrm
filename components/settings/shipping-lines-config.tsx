"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., MAERSK, MSC" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Maersk Line" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 马士基航运" },
  { key: "type", label: "Type", type: "text", required: true, placeholder: "e.g., Ocean, Air" },
  { key: "website", label: "Website", type: "text", placeholder: "e.g., https://www.maersk.com" },
  { key: "contact", label: "Contact", type: "text", placeholder: "Contact information" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the carrier" },
]

export function ShippingLinesConfig() {
  return (
    <ConfigTableTemplate
      title="Shipping Lines Configuration"
      description="Manage shipping companies and carriers."
      tableName="shipping_lines"
      fields={fields}
      searchFields={["code", "name", "name_cn", "type"]}
    />
  )
}
