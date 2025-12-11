"use client"

import { createContext, useContext, useEffect, useState, type ReactNode } from "react"
import { createClient } from "@/lib/supabase/client"
import type { UserProfile, RegisterData } from "@/lib/types/user"
import { mapSupabaseUserToProfile } from "@/lib/types/user"

interface AuthContextType {
  user: UserProfile | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  register: (userData: RegisterData) => Promise<{ success: boolean; error?: string }>
  logout: () => Promise<void>
  updateProfile: (updates: Partial<UserProfile>) => Promise<{ success: boolean; error?: string }>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const supabase = createClient()

  const refreshUser = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser()
    setUser(authUser ? mapSupabaseUserToProfile(authUser) : null)
  }

  useEffect(() => {
    // 检查初始 session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ? mapSupabaseUserToProfile(session.user) : null)
      setIsLoading(false)
    })

    // 监听认证状态变化
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ? mapSupabaseUserToProfile(session.user) : null)
      setIsLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  const login = async (email: string, password: string) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error
      
      setUser(data.user ? mapSupabaseUserToProfile(data.user) : null)
      return { success: true }
    } catch (error: any) {
      console.error("Login error:", error)
      
      // 友好的错误消息处理
      let errorMessage = "登录失败，请稍后重试"
      
      if (error.message?.includes("Failed to fetch") || error.message?.includes("fetch")) {
        errorMessage = "网络连接失败，请检查网络后重试"
      } else if (error.message?.includes("Invalid login credentials")) {
        errorMessage = "邮箱或密码错误"
      } else if (error.message?.includes("Email not confirmed")) {
        errorMessage = "邮箱未验证，请先验证邮箱"
      } else if (error.message) {
        errorMessage = error.message
      }
      
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const register = async (userData: RegisterData) => {
    setIsLoading(true)
    try {
      const { data, error } = await supabase.auth.signUp({
        email: userData.email,
        password: userData.password,
        options: {
          data: {
            first_name: userData.firstName,
            last_name: userData.lastName,
            company: userData.company,
            role: 'User', // 新用户默认角色（第一个用户会被触发器自动设为 Admin）
            is_active: true,
          },
        },
      })

      if (error) throw error
      
      setUser(data.user ? mapSupabaseUserToProfile(data.user) : null)
      return { success: true }
    } catch (error: any) {
      console.error("Registration error:", error)
      
      // 友好的错误消息处理
      let errorMessage = "注册失败，请稍后重试"
      
      if (error.message?.includes("Failed to fetch") || error.message?.includes("fetch")) {
        errorMessage = "网络连接失败，请检查网络后重试"
      } else if (error.message?.includes("User already registered")) {
        errorMessage = "该邮箱已被注册"
      } else if (error.message?.includes("Password")) {
        errorMessage = "密码格式不符合要求（至少6位）"
      } else if (error.message) {
        errorMessage = error.message
      }
      
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const updateProfile = async (updates: Partial<UserProfile>) => {
    setIsLoading(true)
    try {
      const metadata: Record<string, any> = {}
      
      if (updates.firstName !== undefined) metadata.first_name = updates.firstName
      if (updates.lastName !== undefined) metadata.last_name = updates.lastName
      if (updates.company !== undefined) metadata.company = updates.company
      if (updates.avatar !== undefined) metadata.avatar = updates.avatar
      // 注意：role 和 isActive 通常由管理员通过 API Route 更新

      const { data, error } = await supabase.auth.updateUser({
        data: metadata
      })

      if (error) throw error
      
      setUser(data.user ? mapSupabaseUserToProfile(data.user) : null)
      return { success: true }
    } catch (error: any) {
      console.error("Update profile error:", error)
      
      // 友好的错误消息处理
      let errorMessage = "更新失败，请稍后重试"
      
      if (error.message?.includes("Failed to fetch") || error.message?.includes("fetch")) {
        errorMessage = "网络连接失败，请检查网络后重试"
      } else if (error.message) {
        errorMessage = error.message
      }
      
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    try {
      await supabase.auth.signOut()
      setUser(null)
    } catch (error) {
      console.error("Logout error:", error)
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider")
  }
  return context
}
