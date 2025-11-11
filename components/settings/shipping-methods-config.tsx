"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., SEA, AIR" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Sea Freight" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 海运" },
  { key: "type", label: "Type", type: "text", required: true, placeholder: "e.g., Express, Standard" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the shipping method" },
]

export function ShippingMethodsConfig() {
  return (
    <ConfigTableTemplate
      title="Shipping Methods Configuration"
      description="Manage shipping and transportation methods."
      tableName="shipping_methods"
      fields={fields}
      searchFields={["code", "name", "name_cn", "type"]}
    />
  )
}
