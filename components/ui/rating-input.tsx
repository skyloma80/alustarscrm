"use client"

import { useState } from "react"
import { cn } from "@/lib/utils"
import { Star } from "lucide-react"

interface RatingInputProps {
  value: number
  onChange: (rating: number) => void
  maxRating?: number
  size?: "sm" | "md" | "lg"
  disabled?: boolean
  className?: string
  showValue?: boolean
}

/**
 * Interactive Rating Input Component
 * Allows users to select a rating by clicking stars
 * Supports hover preview
 */
export function RatingInput({
  value,
  onChange,
  maxRating = 5,
  size = "md",
  disabled = false,
  className,
  showValue = false,
}: RatingInputProps) {
  const [hoverRating, setHoverRating] = useState<number | null>(null)

  const sizeClasses = {
    sm: "h-4 w-4",
    md: "h-5 w-5",
    lg: "h-6 w-6",
  }

  const displayRating = hoverRating !== null ? hoverRating : value

  const handleClick = (rating: number) => {
    if (!disabled) {
      onChange(rating)
    }
  }

  const handleMouseEnter = (rating: number) => {
    if (!disabled) {
      setHoverRating(rating)
    }
  }

  const handleMouseLeave = () => {
    setHoverRating(null)
  }

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <div 
        className="flex items-center gap-0.5"
        onMouseLeave={handleMouseLeave}
      >
        {Array.from({ length: maxRating }).map((_, index) => {
          const rating = index + 1
          const isFilled = rating <= displayRating

          return (
            <button
              key={index}
              type="button"
              onClick={() => handleClick(rating)}
              onMouseEnter={() => handleMouseEnter(rating)}
              disabled={disabled}
              className={cn(
                "transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 rounded",
                disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:scale-110"
              )}
            >
              <Star
                className={cn(
                  sizeClasses[size],
                  "transition-colors duration-150",
                  isFilled
                    ? "fill-yellow-400 text-yellow-400"
                    : "fill-none text-gray-300 dark:text-gray-600"
                )}
              />
            </button>
          )
        })}
      </div>
      
      {showValue && (
        <span className="ml-2 text-sm font-medium text-muted-foreground">
          {value > 0 ? `${value}/${maxRating}` : "Not rated"}
        </span>
      )}
    </div>
  )
}
