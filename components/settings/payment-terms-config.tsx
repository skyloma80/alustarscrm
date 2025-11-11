"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., NET30, TT" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Net 30 Days" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 30天内付款" },
  { key: "type", label: "Type", type: "text", required: true, placeholder: "e.g., Credit, Prepaid" },
  { key: "days", label: "Days", type: "number", placeholder: "Number of days" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the payment term" },
]

export function PaymentTermsConfig() {
  return (
    <ConfigTableTemplate
      title="Payment Terms Configuration"
      description="Manage payment terms and conditions."
      tableName="payment_terms"
      fields={fields}
      searchFields={["code", "name", "name_cn", "type"]}
    />
  )
}
