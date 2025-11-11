"use client"

import { useState } from "react"
import { Check, ChevronsUpDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

// 常见国家列表
const countries = [
  { value: "China", label: "China (中国)" },
  { value: "United States", label: "United States (美国)" },
  { value: "United Kingdom", label: "United Kingdom (英国)" },
  { value: "Germany", label: "Germany (德国)" },
  { value: "France", label: "France (法国)" },
  { value: "Japan", label: "Japan (日本)" },
  { value: "South Korea", label: "South Korea (韩国)" },
  { value: "India", label: "India (印度)" },
  { value: "Canada", label: "Canada (加拿大)" },
  { value: "Australia", label: "Australia (澳大利亚)" },
  { value: "Italy", label: "Italy (意大利)" },
  { value: "Spain", label: "Spain (西班牙)" },
  { value: "Brazil", label: "Brazil (巴西)" },
  { value: "Mexico", label: "Mexico (墨西哥)" },
  { value: "Indonesia", label: "Indonesia (印度尼西亚)" },
  { value: "Netherlands", label: "Netherlands (荷兰)" },
  { value: "Saudi Arabia", label: "Saudi Arabia (沙特阿拉伯)" },
  { value: "Turkey", label: "Turkey (土耳其)" },
  { value: "Switzerland", label: "Switzerland (瑞士)" },
  { value: "Poland", label: "Poland (波兰)" },
  { value: "Belgium", label: "Belgium (比利时)" },
  { value: "Sweden", label: "Sweden (瑞典)" },
  { value: "Ireland", label: "Ireland (爱尔兰)" },
  { value: "Austria", label: "Austria (奥地利)" },
  { value: "Singapore", label: "Singapore (新加坡)" },
  { value: "Malaysia", label: "Malaysia (马来西亚)" },
  { value: "Thailand", label: "Thailand (泰国)" },
  { value: "Vietnam", label: "Vietnam (越南)" },
  { value: "Philippines", label: "Philippines (菲律宾)" },
  { value: "Pakistan", label: "Pakistan (巴基斯坦)" },
  { value: "Bangladesh", label: "Bangladesh (孟加拉国)" },
  { value: "Nigeria", label: "Nigeria (尼日利亚)" },
  { value: "Egypt", label: "Egypt (埃及)" },
  { value: "South Africa", label: "South Africa (南非)" },
  { value: "Argentina", label: "Argentina (阿根廷)" },
  { value: "Colombia", label: "Colombia (哥伦比亚)" },
  { value: "Chile", label: "Chile (智利)" },
  { value: "Peru", label: "Peru (秘鲁)" },
  { value: "New Zealand", label: "New Zealand (新西兰)" },
  { value: "UAE", label: "United Arab Emirates (阿联酋)" },
]

interface CountrySelectProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
}

export function CountrySelect({
  value,
  onChange,
  placeholder = "Select country...",
  className,
}: CountrySelectProps) {
  const [open, setOpen] = useState(false)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between", className)}
        >
          {value
            ? countries.find((country) => country.value === value)?.label
            : placeholder}
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-full p-0" align="start">
        <Command>
          <CommandInput placeholder="Search country..." />
          <CommandEmpty>No country found.</CommandEmpty>
          <CommandGroup className="max-h-64 overflow-auto">
            {countries.map((country) => (
              <CommandItem
                key={country.value}
                value={country.value}
                onSelect={(currentValue) => {
                  onChange(currentValue === value ? "" : currentValue)
                  setOpen(false)
                }}
              >
                <Check
                  className={cn(
                    "mr-2 h-4 w-4",
                    value === country.value ? "opacity-100" : "opacity-0"
                  )}
                />
                {country.label}
              </CommandItem>
            ))}
          </CommandGroup>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
