import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/**
 * GET /api/exchange-rates
 * 获取今日汇率（从数据库）
 * 如果今日汇率不存在，从 API 获取并保存
 */
export async function GET(request: Request) {
  try {
    const supabase = await createClient()
    const { searchParams } = new URL(request.url)
    const forceUpdate = searchParams.get('force') === 'true'
    
    const today = new Date().toISOString().split('T')[0] // YYYY-MM-DD
    
    console.log('📊 查询今日汇率:', today)

    // 1. 从数据库查询今日汇率
    if (!forceUpdate) {
      const { data: todayRates, error: queryError } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('rate_date', today)
        .eq('base_currency', 'CNY')

      if (!queryError && todayRates && todayRates.length > 0) {
        console.log('✅ 从数据库返回今日汇率:', todayRates.length, '条记录')
        
        // 转换为前端需要的格式
        const rates: { [key: string]: number } = {}
        todayRates.forEach(rate => {
          rates[rate.target_currency] = parseFloat(rate.rate)
        })
        
        return NextResponse.json({
          base: 'CNY',
          rates,
          rate_date: today,
          updated_at: todayRates[0].updated_at,
          source: 'database',
          from_db: true
        })
      }
    }

    // 2. 数据库没有今日汇率 or 强制更新，从 API 获取
    console.log('🌐 从 ExchangeRate-API 获取最新汇率...')
    
    const response = await fetch('https://api.exchangerate-api.com/v4/latest/CNY', {
      cache: forceUpdate ? 'no-store' : 'default'
    })

    if (!response.ok) {
      throw new Error(`API 请求失败: ${response.status}`)
    }

    const apiData = await response.json()
    
    // 3. 准备要保存的汇率数据
    const currencies = ['CNY', 'USD', 'EUR', 'GBP', 'JPY', 'HKD']
    const ratesToInsert = currencies.map(currency => ({
      base_currency: 'CNY',
      target_currency: currency,
      rate: currency === 'CNY' ? 1.0 : apiData.rates[currency],
      rate_date: today,
      source: 'exchangerate-api.com',
      raw_data: {
        full_response: {
          base: apiData.base,
          date: apiData.date,
          time_last_updated: apiData.time_last_updated
        }
      }
    }))

    // 4. 保存到数据库（使用 upsert）
    const { data: insertedRates, error: insertError } = await supabase
      .from('exchange_rates')
      .upsert(ratesToInsert, {
        onConflict: 'base_currency,target_currency,rate_date',
        ignoreDuplicates: false
      })
      .select()

    if (insertError) {
      console.error('❌ 保存汇率到数据库失败:', insertError)
      // 继续执行，返回从 API 获取的数据
    } else {
      console.log('✅ 汇率已保存到数据库:', insertedRates?.length, '条记录')
    }

    // 5. 返回汇率数据
    const rates: { [key: string]: number } = {}
    currencies.forEach(currency => {
      rates[currency] = currency === 'CNY' ? 1.0 : apiData.rates[currency]
    })

    return NextResponse.json({
      base: 'CNY',
      rates,
      rate_date: today,
      updated_at: new Date().toISOString(),
      source: 'exchangerate-api.com',
      from_db: false,
      saved_to_db: !insertError
    })

  } catch (error: any) {
    console.error('❌ 获取汇率失败:', error)
    
    // 回退方案：从数据库获取最近的汇率
    try {
      const supabase = await createClient()
      const { data: latestRates } = await supabase
        .from('exchange_rates')
        .select('*')
        .eq('base_currency', 'CNY')
        .order('rate_date', { ascending: false })
        .limit(6)

      if (latestRates && latestRates.length > 0) {
        console.log('⚠️ 使用数据库最近的汇率 (', latestRates[0].rate_date, ')')
        
        const rates: { [key: string]: number } = {}
        latestRates.forEach(rate => {
          rates[rate.target_currency] = parseFloat(rate.rate)
        })
        
        return NextResponse.json({
          base: 'CNY',
          rates,
          rate_date: latestRates[0].rate_date,
          updated_at: latestRates[0].updated_at,
          source: 'database_fallback',
          from_db: true,
          error: error.message
        })
      }
    } catch (dbError) {
      console.error('❌ 从数据库获取汇率也失败:', dbError)
    }

    // 最终回退：返回硬编码的默认汇率
    return NextResponse.json({
      base: 'CNY',
      rates: {
        CNY: 1.0,
        USD: 0.14,
        EUR: 0.13,
        GBP: 0.11,
        JPY: 20.5,
        HKD: 1.09,
      },
      rate_date: new Date().toISOString().split('T')[0],
      updated_at: new Date().toISOString(),
      source: 'hardcoded_fallback',
      from_db: false,
      error: error.message
    }, { status: 200 })
  }
}
