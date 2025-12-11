"use client"

import { useEffect, useMemo, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Plus, Upload, FileSpreadsheet } from "lucide-react"
import { PROJECT_STAGES, getStagePercent } from "@/components/config/project-workflow"
import { useToast } from "@/hooks/use-toast"
import { ProjectImportDialog } from "@/components/projects/project-import-dialog"

type ProjectRow = {
	id: string
	project_number: string
	name: string
	customer_name: string | null
	status: string | null
	stage: string | null
	probability: number | null
	expected_close_date: string | null
	notes: string | null
	created_at: string
}

const PAGE_SIZE = 24

export default function ProjectsPage() {
	const router = useRouter()
	const { toast } = useToast()
	// ✅ 使用 useMemo 缓存 supabase 实例，避免重复创建
	const supabase = useMemo(() => createClient(), [])

	const [projects, setProjects] = useState<ProjectRow[]>([])
	const [loading, setLoading] = useState(true)
	const [page, setPage] = useState(1)
	const [totalCount, setTotalCount] = useState(0)
	const [importDialogOpen, setImportDialogOpen] = useState(false)
	const [exporting, setExporting] = useState(false)

	const loadData = useCallback(async () => {
		setLoading(true)
		const startTime = performance.now()
		try {
			let query = supabase
				.from("projects")
				.select(
					"id, project_number, name, customer_name, status, stage, probability, expected_close_date, notes, created_at",
					{ count: "exact" },
				)
				.order("created_at", { ascending: false })

			const from = (page - 1) * PAGE_SIZE
			const to = from + PAGE_SIZE - 1
			query = query.range(from, to)

			const { data, error, count } = await query
			if (error) throw error
			setProjects((data as ProjectRow[]) || [])
			setTotalCount(count || 0)

			// 性能监控
			const endTime = performance.now()
			console.log(`📊 Projects loaded in ${(endTime - startTime).toFixed(0)}ms`)
		} catch (err) {
			console.error("Failed to load projects:", err)
		} finally {
			setLoading(false)
		}
	}, [page, supabase])

	// ✅ 使用 useEffect 调用 loadData
	useEffect(() => {
		void loadData()
	}, [loadData])

	const handleExport = async () => {
		setExporting(true)
		try {
			const response = await fetch('/api/projects/export')
			if (response.ok) {
				const blob = await response.blob()
				const downloadUrl = window.URL.createObjectURL(blob)
				const a = document.createElement('a')
				a.href = downloadUrl
				a.download = `projects_${new Date().toISOString().split('T')[0]}.xlsx`
				document.body.appendChild(a)
				a.click()
				window.URL.revokeObjectURL(downloadUrl)
				document.body.removeChild(a)
				toast({
					title: "导出成功",
					description: "项目数据已导出到 Excel",
				})
			} else {
				toast({
					title: "导出失败",
					description: "无法导出项目数据",
					variant: "destructive",
				})
			}
		} catch (error) {
			console.error('Export error:', error)
			toast({
				title: "导出错误",
				description: "导出过程中出现错误",
				variant: "destructive",
			})
		} finally {
			setExporting(false)
		}
	}

	const handleImportComplete = () => {
		toast({
			title: "导入成功",
			description: "项目数据已导入",
		})
		loadData()
	}

	const totalPages = Math.ceil(totalCount / PAGE_SIZE)

	const statusBadgeClass = (status?: string | null) => {
		const s = (status || "").toLowerCase()
		if (s.includes("overdue")) return "bg-red-100 text-red-700"
		if (s.includes("risk") || s.includes("at risk")) return "bg-yellow-100 text-yellow-700"
		if (s.includes("hold")) return "bg-indigo-100 text-indigo-700"
		if (s.includes("track") || s.includes("active") || s.includes("in progress"))
			return "bg-green-100 text-green-700"
		return "bg-gray-100 text-gray-700"
	}

	const formatDate = (iso?: string | null) => {
		if (!iso) return "TBD"
		try {
			const d = new Date(iso)
			return d.toLocaleDateString()
		} catch {
			return "TBD"
		}
	}

	const ProgressBar = ({ value }: { value: number }) => {
		const clamped = Math.max(0, Math.min(100, value))
		return (
			<div className="w-full h-2.5 rounded-full bg-gray-100">
				<div
					className="h-2.5 rounded-full bg-blue-500 transition-all"
					style={{ width: `${clamped}%` }}
				/>
			</div>
		)
	}

	const progressFromStage = (s?: string | null) => getStagePercent(s || undefined)

	return (
		<MainLayout>
			<div className="p-4 sm:p-6 lg:p-8">
				<div className="flex items-center justify-between mb-4 sm:mb-6 gap-3">
					<h1 className="text-2xl sm:text-3xl font-bold">Projects</h1>
					<div className="flex items-center gap-2">
						<Button 
							variant="outline"
							size="sm" 
							onClick={() => setImportDialogOpen(true)}
						>
							<Upload className="mr-2 h-4 w-4" />
							<span className="hidden sm:inline">从Excel导入</span>
						</Button>
						<Button 
							variant="outline"
							size="sm" 
							onClick={handleExport}
							disabled={exporting}
						>
							{exporting ? (
								<>
									<div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
									<span className="hidden sm:inline">导出中...</span>
								</>
							) : (
								<>
									<FileSpreadsheet className="mr-2 h-4 w-4" />
									<span className="hidden sm:inline">导出到Excel</span>
								</>
							)}
						</Button>
						<Button 
							size="sm" 
							className="gap-1.5" 
							onClick={() => router.push("/projects/new")}
						>
							<Plus className="h-4 w-4" />
							<span className="hidden sm:inline">New</span>
						</Button>
					</div>
				</div>

				{/* Cards grid */}
				<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
					{loading && Array.from({ length: 8 }).map((_, i) => (
						<Card
							key={`skeleton-${i}`}
							className="p-4 sm:p-6 animate-pulse min-h-[160px] sm:min-h-[180px]"
						>
							<div className="h-4 w-2/3 bg-gray-200 rounded mb-2" />
							<div className="h-3 w-24 bg-gray-200 rounded mb-4" />
							<div className="h-3 w-full bg-gray-200 rounded mb-2" />
							<div className="h-3 w-5/6 bg-gray-200 rounded mb-4" />
							<div className="h-2.5 w-full bg-gray-200 rounded mb-2" />
							<div className="flex justify-between mt-3">
								<div className="h-3 w-24 bg-gray-200 rounded" />
								<div className="h-3 w-24 bg-gray-200 rounded" />
							</div>
						</Card>
					))}

					{!loading &&
					projects.map((p) => {
							const percent = progressFromStage(p.stage)
							return (
								<Card
								key={p.id}
								className="p-4 sm:p-6 cursor-pointer hover:bg-gray-50"
								onClick={() => router.push(`/projects/${p.id}`)}
								role="button"
								tabIndex={0}
								onKeyDown={(e) => {
									if (e.key === "Enter" || e.key === " ") {
										e.preventDefault()
										router.push(`/projects/${p.id}`)
									}
								}}
							>
								<div className="flex items-start justify-between gap-2 sm:gap-3">
									<div className="min-w-0 flex-1">
										<div className="text-sm sm:text-base font-semibold leading-6 truncate">{p.name}</div>
										<div className="text-xs text-gray-500 mt-0.5 truncate">{p.customer_name}</div>
									</div>
									<Badge className={`${statusBadgeClass(p.status)} shrink-0 text-xs`}>
										{p.status || "—"}
									</Badge>
								</div>
								<p className="text-sm text-gray-600 mt-2 sm:mt-3 line-clamp-2">
									{p.notes || "No description"}
								</p>

								<div className="mt-3 sm:mt-4">
									<ProgressBar value={percent} />
								</div>

								<div className="mt-2 sm:mt-3 flex items-center justify-between text-xs text-gray-600 gap-2">
									<div className="shrink-0">{percent}% Complete</div>
									<div className="text-right truncate">
										<span className="hidden sm:inline">Due: </span>
										<span className="font-medium text-gray-800">{formatDate(p.expected_close_date)}</span>
									</div>
								</div>
							</Card>
							)
						})}
				</div>

				{/* Pagination */}
				{totalPages > 1 && (
					<div className="flex items-center justify-center gap-2 sm:gap-3 mt-6 sm:mt-8">
						<Button
							variant="outline"
							size="sm"
							disabled={page <= 1}
							onClick={() => setPage((p) => Math.max(1, p - 1))}
						>
							Prev
						</Button>
						<div className="text-xs sm:text-sm text-gray-600">
							Page <span className="font-medium text-gray-800">{page}</span> / {totalPages}
						</div>
						<Button
						variant="outline"
						size="sm"
						disabled={page >= totalPages}
						onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
					>
						Next
					</Button>
				</div>
			)}

			</div>

			{/* Import Dialog */}
			<ProjectImportDialog
				open={importDialogOpen}
				onOpenChange={setImportDialogOpen}
				onImportComplete={handleImportComplete}
			/>
		</MainLayout>
	)
}
