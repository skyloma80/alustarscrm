"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState, useEffect } from "react"
import {
  Bell,
  Search,
  Menu,
  User,
  Settings,
  Database,
  LogOut,
  Bot,
  BarChart3,
  FolderKanban,
  Users,
  Factory,
  FileText,
  ShoppingCart,
  Truck,
  ClipboardCheck,
  Shield,
  Anchor,
  Plane,
  ChevronDown,
  HardDrive,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

const menuItems = [
  {
    title: "Dashboard",
    href: "/dashboard",
    icon: BarChart3,
  },
  {
    title: "Projects",
    href: "/projects",
    icon: FolderKanban,
  },
  {
    title: "Customers",
    href: "/customers",
    icon: Users,
  },
  {
    title: "Suppliers",
    href: "/suppliers",
    icon: Factory,
  },
  {
    title: "Service Providers",
    icon: Truck,
    hasDropdown: true,
    children: [
      {
        title: "物流服务商",
        href: "/service-providers/logistics",
        icon: Truck,
      },
      {
        title: "质检机构",
        href: "/service-providers/inspection",
        icon: ClipboardCheck,
      },
      {
        title: "保险公司",
        href: "/service-providers/insurance",
        icon: Shield,
      },
      {
        title: "报关行",
        href: "/service-providers/customs",
        icon: Anchor,
      },
      {
        title: "国际货代",
        href: "/service-providers/freight",
        icon: Plane,
      },
    ],
  },
  {
    title: "Files",
    href: "/files",
    icon: HardDrive,
  },
  {
    title: "Sales Orders",
    href: "/orders",
    icon: ShoppingCart,
  },
  {
    title: "Invoices",
    href: "/invoices",
    icon: FileText,
  },
  {
    title: "Purchase Orders",
    href: "/purchase-orders",
    icon: ShoppingCart,
  },
   
  {
    title: "Config",
    href: "/config",
    icon: Settings,
  },
]

export function Header() {
  const router = useRouter()
  const pathname = usePathname()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [userName, setUserName] = useState<string | null>(null)
  const supabase = createClient()

  // 获取当前用户信息
  useEffect(() => {
    const loadUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        setUserEmail(user.email || null)
        // 尝试从用户元数据中获取用户名
        const fullName = user.user_metadata?.full_name || user.user_metadata?.name
        const firstName = user.user_metadata?.first_name
        const lastName = user.user_metadata?.last_name
        
        // 优先使用完整名称，否则尝试组合姓和名，最后使用邮箱前缀
        if (fullName) {
          setUserName(fullName)
        } else if (firstName || lastName) {
          setUserName([firstName, lastName].filter(Boolean).join(' '))
        } else if (user.email) {
          // 如果没有名字，使用邮箱前缀作为显示名称
          setUserName(user.email.split('@')[0])
        }
      }
    }
    loadUser()
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push("/login")
  }

  const handleUserSettings = () => {
    router.push("/user-settings")
  }

  const handleSystemSettings = () => {
    router.push("/settings")
  }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between whitespace-nowrap border-b border-border-light-html bg-content-light-html px-6 dark:border-border-dark-html dark:bg-content-dark-html">
      {/* Left: Logo and Navigation */}
      <div className="flex items-center gap-8">
        {/* Logo */}
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="text-primary-html size-8">
            <svg fill="currentColor" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
              <path clipRule="evenodd" d="M24 18.4228L42 11.475V34.3663C42 34.7796 41.7457 35.1504 41.3601 35.2992L24 42V18.4228Z" fillRule="evenodd"></path>
              <path clipRule="evenodd" d="M24 8.18819L33.4123 11.574L24 15.2071L14.5877 11.574L24 8.18819ZM9 15.8487L21 20.4805V37.6263L9 32.9945V15.8487ZM27 37.6263V20.4805L39 15.8487V32.9945L27 37.6263ZM25.354 2.29885C24.4788 1.98402 23.5212 1.98402 22.646 2.29885L4.98454 8.65208C3.7939 9.08038 3 10.2097 3 11.475V34.3663C3 36.0196 4.01719 37.5026 5.55962 38.098L22.9197 44.7987C23.6149 45.0671 24.3851 45.0671 25.0803 44.7987L42.4404 38.098C43.9828 37.5026 45 36.0196 45 34.3663V11.475C45 10.2097 44.2061 9.08038 43.0155 8.65208L25.354 2.29885Z" fillRule="evenodd"></path>
            </svg>
          </div>
          <h1 className="text-xl font-bold">AlustarsCRM</h1>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-2 md:flex">
          {menuItems.map((item) => {
            const Icon = item.icon
            
            // 处理下拉菜单项
            if (item.hasDropdown && item.children) {
              const isActive = item.children.some(
                child => pathname === child.href || pathname.startsWith(child.href + "/")
              )
              
              return (
                <DropdownMenu key={item.title}>
                  <DropdownMenuTrigger asChild>
                    <button
                      className={
                        isActive
                          ? "flex items-center gap-2 rounded-md bg-primary-html/10 px-3 py-2 text-sm font-medium text-primary-html dark:bg-primary-html/20"
                          : "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-text-light-secondary-html hover:bg-background-light-html hover:text-text-light-primary-html dark:text-text-dark-secondary-html dark:hover:bg-background-dark-html dark:hover:text-text-dark-primary-html"
                      }
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.title}</span>
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="w-48">
                    {item.children.map((child) => {
                      const ChildIcon = child.icon
                      const isChildActive = pathname === child.href || pathname.startsWith(child.href + "/")
                      
                      return (
                        <DropdownMenuItem key={child.href} asChild>
                          <Link
                            href={child.href}
                            className={
                              isChildActive
                                ? "flex items-center gap-2 text-primary-html font-medium cursor-pointer"
                                : "flex items-center gap-2 cursor-pointer"
                            }
                          >
                            <ChildIcon className="h-4 w-4" />
                            <span>{child.title}</span>
                          </Link>
                        </DropdownMenuItem>
                      )
                    })}
                  </DropdownMenuContent>
                </DropdownMenu>
              )
            }
            
            // 处理普通菜单项
            const isActive = pathname === item.href || (item.href && pathname.startsWith(item.href + "/"))

            return (
              <Link
                key={item.href}
                href={item.href || "#"}
                className={
                  isActive
                    ? "flex items-center gap-2 rounded-md bg-primary-html/10 px-3 py-2 text-sm font-medium text-primary-html dark:bg-primary-html/20"
                    : "flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-text-light-secondary-html hover:bg-background-light-html hover:text-text-light-primary-html dark:text-text-dark-secondary-html dark:hover:bg-background-dark-html dark:hover:text-text-dark-primary-html"
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.title}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Right: Search, Notifications, User Menu */}
      <div className="flex items-center gap-4">
        

        {/* Notifications */}
        <button className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-background-light-html dark:bg-background-dark-html">
          <Bell className="h-5 w-5 text-text-light-secondary-html dark:text-text-dark-secondary-html" />
        </button>

        {/* User Avatar with Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0">
              <Avatar className="h-10 w-10">
                <AvatarImage src="https://lh3.googleusercontent.com/aida-public/AB6AXuB1PX1pxJ2ExtXWOhU3izFS5R6wBhp_7YmPiB3t02kOIBF1kgYK3aXvLNr4cxUfzsSWkgn0Qmsr5ynas9oQl7n5fJiATlo5TrwE3T6VDgRVukeboW_l14-FhKlHAscn7zTcPq4Z7B7qvTo3MqByHdRmL81zv1nKkgvrf2VKunqf9CrN9H8DABjO8RZ_peW4WO468RByk5EjyVfz7CVVP0fDZ7b24du1nX7cX-s5Zg3x3Z0w7qFYxWFsvb6_jkdnGpx_EOIEPTMJdtM" alt="User" />
                <AvatarFallback>U</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end" forceMount>
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{userName || 'User'}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {userEmail || 'Loading...'}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleUserSettings}>
              <User className="mr-2 h-4 w-4" />
              <span>User Settings</span>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleSystemSettings}>
              <Database className="mr-2 h-4 w-4" />
              <span>System Settings</span>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="text-destructive">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Logout</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Mobile Menu Button */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <button className="md:hidden">
              <Menu className="h-5 w-5" />
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80">
            <SheetHeader>
              <SheetTitle>Menu</SheetTitle>
            </SheetHeader>
            <nav className="mt-6 flex flex-col space-y-2">
              {menuItems.map((item) => {
                const Icon = item.icon
                
                // 处理下拉菜单项（移动端展开显示所有子项）
                if (item.hasDropdown && item.children) {
                  return (
                    <div key={item.title} className="space-y-1">
                      {/* 父级标题 */}
                      <div className="flex items-center gap-3 px-3 py-2 text-sm font-semibold text-text-light-secondary-html dark:text-text-dark-secondary-html">
                        <Icon className="h-5 w-5" />
                        <span>{item.title}</span>
                      </div>
                      {/* 子项列表 */}
                      {item.children.map((child) => {
                        const ChildIcon = child.icon
                        const isChildActive = pathname === child.href || pathname.startsWith(child.href + "/")
                        
                        return (
                          <Link
                            key={child.href}
                            href={child.href}
                            onClick={() => setMobileMenuOpen(false)}
                          >
                            <button
                              className={
                                isChildActive
                                  ? "w-full flex items-center justify-start gap-3 rounded-md bg-primary-html/10 px-3 py-2 pl-8 text-primary-html font-semibold"
                                  : "w-full flex items-center justify-start gap-3 rounded-md px-3 py-2 pl-8 text-text-light-secondary-html hover:bg-background-light-html hover:text-text-light-primary-html dark:text-text-dark-secondary-html dark:hover:bg-background-dark-html dark:hover:text-text-dark-primary-html"
                              }
                            >
                              <ChildIcon className="h-4 w-4" />
                              <span className="text-sm">{child.title}</span>
                            </button>
                          </Link>
                        )
                      })}
                    </div>
                  )
                }
                
                // 处理普通菜单项
                const isActive = pathname === item.href || (item.href && pathname.startsWith(item.href + "/"))

                return (
                  <Link
                    key={item.href}
                    href={item.href || "#"}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <button
                      className={
                        isActive
                          ? "w-full flex items-center justify-start gap-3 rounded-md bg-primary-html/10 px-3 py-2 text-primary-html font-semibold"
                          : "w-full flex items-center justify-start gap-3 rounded-md px-3 py-2 text-text-light-secondary-html hover:bg-background-light-html hover:text-text-light-primary-html dark:text-text-dark-secondary-html dark:hover:bg-background-dark-html dark:hover:text-text-dark-primary-html"
                      }
                    >
                      <Icon className="h-5 w-5" />
                      <span>{item.title}</span>
                    </button>
                  </Link>
                )
              })}
              <div className="pt-4 border-t border-border-light-html dark:border-border-dark-html space-y-2">
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3"
                  onClick={() => {
                    handleUserSettings()
                    setMobileMenuOpen(false)
                  }}
                >
                  <User className="h-5 w-5" />
                  <span>User Settings</span>
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3"
                  onClick={() => {
                    handleSystemSettings()
                    setMobileMenuOpen(false)
                  }}
                >
                  <Database className="h-5 w-5" />
                  <span>System Settings</span>
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-3 text-destructive"
                  onClick={handleLogout}
                >
                  <LogOut className="h-5 w-5" />
                  <span>Logout</span>
                </Button>
              </div>
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
