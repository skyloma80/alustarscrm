"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., ISO9001, CE" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., ISO 9001" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., ISO 9001认证" },
  { key: "issuer", label: "Issuer", type: "text", placeholder: "e.g., ISO" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the certification" },
]

export function CertificationsConfig() {
  return (
    <ConfigTableTemplate
      title="Certifications Configuration"
      description="Manage product certifications and quality standards."
      tableName="certifications"
      fields={fields}
      searchFields={["code", "name", "name_cn", "issuer"]}
    />
  )
}
