import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

// 港口数据接口
interface Port {
  code: string
  name: string
  name_cn: string
  country: string
}

// 机场数据接口
interface Airport {
  code: string
  name: string
  name_cn: string
  city: string
}

interface ShipmentConfig {
  shipping_lines: string[]
  airlines: string[]
  freight_forwarders: string[]
  china_ports: Port[]
  international_ports: Port[]
  china_airports: Airport[]
  international_airports: Airport[]
  all_ports: Port[]
  all_airports: Airport[]
  // 格式化选项（用于 SearchableSelect）
  port_options: string[]
  airport_options: string[]
}

const defaultConfig: ShipmentConfig = {
  shipping_lines: [],
  airlines: [],
  freight_forwarders: [],
  china_ports: [],
  international_ports: [],
  china_airports: [],
  international_airports: [],
  all_ports: [],
  all_airports: [],
  port_options: [],
  airport_options: [],
}

let cachedConfig: ShipmentConfig | null = null

export function useShipmentConfig() {
  const [config, setConfig] = useState<ShipmentConfig>(cachedConfig || defaultConfig)
  const [loading, setLoading] = useState(!cachedConfig)

  useEffect(() => {
    // 如果已有缓存，直接使用
    if (cachedConfig) {
      setConfig(cachedConfig)
      setLoading(false)
      return
    }

    const fetchConfig = async () => {
      try {
        const supabase = createClient()
        
        const { data, error } = await supabase
          .from('app_config')
          .select('config_key, config_value')
          .eq('config_type', 'shipment')
          .eq('is_active', true)

        if (error) throw error

        if (data) {
          const newConfig: ShipmentConfig = {
            shipping_lines: [],
            airlines: [],
            freight_forwarders: [],
            china_ports: [],
            international_ports: [],
            china_airports: [],
            international_airports: [],
            all_ports: [],
            all_airports: [],
            port_options: [],
            airport_options: [],
          }

          data.forEach((item) => {
            switch (item.config_key) {
              case 'shipment_shipping_lines':
                newConfig.shipping_lines = item.config_value?.options || []
                break
              case 'shipment_airlines':
                newConfig.airlines = item.config_value?.options || []
                break
              case 'shipment_freight_forwarders':
                newConfig.freight_forwarders = item.config_value?.options || []
                break
              case 'shipment_china_ports':
                newConfig.china_ports = item.config_value?.ports || []
                break
              case 'shipment_international_ports':
                newConfig.international_ports = item.config_value?.ports || []
                break
              case 'shipment_china_airports':
                newConfig.china_airports = item.config_value?.airports || []
                break
              case 'shipment_international_airports':
                newConfig.international_airports = item.config_value?.airports || []
                break
            }
          })

          // 合并港口和机场
          newConfig.all_ports = [
            ...newConfig.china_ports,
            ...newConfig.international_ports,
          ]
          newConfig.all_airports = [
            ...newConfig.china_airports,
            ...newConfig.international_airports,
          ]

          // 格式化为选项列表（用于 SearchableSelect）
          newConfig.port_options = newConfig.all_ports.map(
            port => `${port.code} - ${port.name} (${port.name_cn})`
          )
          newConfig.airport_options = newConfig.all_airports.map(
            airport => `${airport.code} - ${airport.name} (${airport.name_cn})`
          )

          // 缓存配置
          cachedConfig = newConfig
          setConfig(newConfig)
        }
      } catch (error) {
        console.error('获取发货配置失败:', error)
        // 失败时使用默认空配置
      } finally {
        setLoading(false)
      }
    }

    fetchConfig()
  }, [])

  return { config, loading }
}

// 清除缓存的辅助函数（用于配置更新后刷新）
export function clearShipmentConfigCache() {
  cachedConfig = null
}
