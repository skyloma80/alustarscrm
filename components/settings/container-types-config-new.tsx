"use client"

import { CONTAINER_TYPES } from "@/lib/constants/trade-standards"
import { ConstantsConfigTemplate } from "./constants-config-template"

export function ContainerTypesConfig() {
  return (
    <ConstantsConfigTemplate
      title="Container Types Configuration"
      description="Standard shipping container types and specifications - 标准集装箱类型"
      data={CONTAINER_TYPES}
      columns={[
        { key: 'code', label: 'Code' },
        { key: 'name', label: 'Name (EN)' },
        { key: 'name_cn', label: 'Name (CN)' },
        { key: 'size', label: 'Size' },
        { key: 'capacity', label: 'Capacity' },
      ]}
    />
  )
}
