"use client"

import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Circle, ArrowRight } from "lucide-react"
import { ORDER_STATUS_FLOW, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS, type OrderStatus } from "@/lib/types/order-management"
import { cn } from "@/lib/utils"

interface StatusProgressProps {
  currentStatus: OrderStatus
  className?: string
}

export function StatusProgress({ currentStatus, className }: StatusProgressProps) {
  const currentIndex = ORDER_STATUS_FLOW.indexOf(currentStatus)
  
  return (
    <div className={cn("w-full", className)}>
      {/* 移动端：垂直展示 */}
      <div className="md:hidden space-y-2">
        {ORDER_STATUS_FLOW.map((status, index) => {
          const isCompleted = index < currentIndex
          const isCurrent = index === currentIndex
          const isPending = index > currentIndex
          
          return (
            <div key={status} className="flex items-center gap-3">
              {/* 图标 */}
              {isCompleted ? (
                <CheckCircle2 className="h-5 w-5 text-green-500 flex-shrink-0" />
              ) : isCurrent ? (
                <Circle className={cn(
                  "h-5 w-5 flex-shrink-0",
                  `text-${ORDER_STATUS_COLORS[status]}-500`
                )} fill="currentColor" />
              ) : (
                <Circle className="h-5 w-5 text-gray-300 flex-shrink-0" />
              )}
              
              {/* 状态标签 */}
              <Badge 
                variant={isCurrent ? "default" : isCompleted ? "secondary" : "outline"}
                className={cn(
                  isCurrent && `bg-${ORDER_STATUS_COLORS[status]}-500 hover:bg-${ORDER_STATUS_COLORS[status]}-600`
                )}
              >
                {ORDER_STATUS_LABELS[status]}
              </Badge>
            </div>
          )
        })}
      </div>

      {/* 桌面端：水平展示 */}
      <div className="hidden md:block">
        <div className="flex items-center justify-between">
          {ORDER_STATUS_FLOW.map((status, index) => {
            const isCompleted = index < currentIndex
            const isCurrent = index === currentIndex
            const isPending = index > currentIndex
            const isLast = index === ORDER_STATUS_FLOW.length - 1
            
            return (
              <div key={status} className="flex items-center flex-1">
                {/* 状态节点 */}
                <div className="flex flex-col items-center gap-2 relative">
                  {/* 图标 */}
                  <div className={cn(
                    "rounded-full p-2 border-2 transition-colors",
                    isCompleted && "bg-green-500 border-green-500",
                    isCurrent && `bg-${ORDER_STATUS_COLORS[status]}-500 border-${ORDER_STATUS_COLORS[status]}-500`,
                    isPending && "bg-white border-gray-300"
                  )}>
                    {isCompleted ? (
                      <CheckCircle2 className="h-5 w-5 text-white" />
                    ) : isCurrent ? (
                      <Circle className="h-5 w-5 text-white" fill="currentColor" />
                    ) : (
                      <Circle className="h-5 w-5 text-gray-400" />
                    )}
                  </div>
                  
                  {/* 状态文字 */}
                  <span className={cn(
                    "text-xs font-medium whitespace-nowrap",
                    isCompleted && "text-green-600",
                    isCurrent && "text-gray-900 font-semibold",
                    isPending && "text-gray-400"
                  )}>
                    {ORDER_STATUS_LABELS[status]}
                  </span>
                </div>
                
                {/* 连接线 */}
                {!isLast && (
                  <div className="flex-1 h-0.5 mx-2 mb-6">
                    <div className={cn(
                      "h-full transition-colors",
                      isCompleted ? "bg-green-500" : "bg-gray-300"
                    )} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
        
        {/* 进度百分比 */}
        <div className="mt-4 flex items-center justify-between text-sm text-gray-500">
          <span>进度</span>
          <span className="font-semibold">
            {currentIndex + 1} / {ORDER_STATUS_FLOW.length}
          </span>
          <span>
            {Math.round(((currentIndex + 1) / ORDER_STATUS_FLOW.length) * 100)}%
          </span>
        </div>
      </div>
    </div>
  )
}
