'use client'

import { useEffect, useState, useRef } from 'react'
import { MainLayout } from '@/components/layout/main-layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  
  // 防止重复调用
  const hasLoadedRef = useRef(false)

  useEffect(() => {
    // 避免 StrictMode 导致的重复调用
    if (hasLoadedRef.current) return
    hasLoadedRef.current = true
    
    loadActivities()
  }, [])

  const loadActivities = async () => {
    try {
      const res = await fetch('/api/dashboard/activities?limit=50')
      const data = await res.json()
      
      if (res.ok) {
        setActivities(data)
      }
    } catch (error) {
      console.error('加载活动记录失败:', error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <MainLayout>
      <div className="p-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Activity History</h1>
          <p className="text-muted-foreground mt-2">
            查看系统中所有用户的活动记录
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>所有活动</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground mt-4">加载中...</p>
              </div>
            ) : activities.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                暂无活动记录
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {activities.map((activity, index) => (
                  <div key={index} className="flex gap-4 py-3 border-b last:border-0">
                    <div className="flex flex-col items-center pt-1">
                      <div className={cn("w-3 h-3 rounded-full", activity.color)} />
                      {index < activities.length - 1 && (
                        <div className="w-px flex-1 bg-border mt-2" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{activity.title}</p>
                          {activity.user && (
                            <p className="text-xs text-muted-foreground mt-1">
                              用户: {activity.user}
                            </p>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground whitespace-nowrap">
                          {activity.time}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  )
}
