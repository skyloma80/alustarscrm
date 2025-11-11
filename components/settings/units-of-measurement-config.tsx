"use client"

import { ConfigTableTemplate, ConfigField } from "./config-table-template"

const fields: ConfigField[] = [
  { key: "code", label: "Code", type: "text", required: true, placeholder: "e.g., KG, M" },
  { key: "name", label: "Name (EN)", type: "text", required: true, placeholder: "e.g., Kilogram" },
  { key: "name_cn", label: "Name (CN)", type: "text", required: true, placeholder: "e.g., 千克" },
  { key: "type", label: "Type", type: "text", required: true, placeholder: "e.g., Weight, Length, Volume" },
  { key: "description", label: "Description", type: "textarea", placeholder: "Details about the unit" },
]

export function UnitsOfMeasurementConfig() {
  return (
    <ConfigTableTemplate
      title="Units of Measurement Configuration"
      description="Manage measurement units for products and shipping."
      tableName="units_of_measurement"
      fields={fields}
      searchFields={["code", "name", "name_cn", "type"]}
    />
  )
}
