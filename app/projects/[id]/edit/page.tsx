"use client"

import { useEffect, useState } from "react"
import { useRouter, useParams } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { MainLayout } from "@/components/layout/main-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
	Select,
	SelectTrigger,
	SelectValue,
	SelectContent,
	SelectItem,
} from "@/components/ui/select"
import { ArrowLeft, Save } from "lucide-react"
import { useAuth } from "@/components/auth-provider"
import { PROJECT_STAGES, PROJECT_STATUSES, getStagePercent } from "@/components/config/project-workflow"

export default function EditProjectPage() {
	const router = useRouter()
	const params = useParams()
	const projectId = params.id as string
	const supabase = createClient()
	const { user } = useAuth()

	const [loading, setLoading] = useState(true)
	const [submitting, setSubmitting] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const [name, setName] = useState("")
	const [customerId, setCustomerId] = useState<string>("")
	const [customerName, setCustomerName] = useState<string>("")
	const [status, setStatus] = useState<string>(PROJECT_STATUSES[0])
	const [stage, setStage] = useState<string>(PROJECT_STAGES[0].value)
	const probability = getStagePercent(stage)
	const [expectedCloseDate, setExpectedCloseDate] = useState<string>("")
	const [notes, setNotes] = useState("")
	const [projectNumber, setProjectNumber] = useState("")

	const [customers, setCustomers] = useState<{ id: string; name: string }[]>([])

	// Load project data
	useEffect(() => {
		const loadProject = async () => {
			try {
				const { data, error } = await supabase
					.from("projects")
					.select("*")
					.eq("id", projectId)
					.single()

				if (error) throw error
				if (!data) throw new Error("Project not found")

				setName(data.name || "")
				setCustomerId(data.customer_id || "")
				setCustomerName(data.customer_name || "")
				setStatus(data.status || PROJECT_STATUSES[0])
				setStage(data.stage || PROJECT_STAGES[0].value)
				setExpectedCloseDate(data.expected_close_date || "")
				setNotes(data.notes || "")
				setProjectNumber(data.project_number || "")
			} catch (err: any) {
				setError(err?.message || "Failed to load project")
			} finally {
				setLoading(false)
			}
		}
		void loadProject()
	}, [projectId, supabase])

	// Load customers
	useEffect(() => {
		const loadCustomers = async () => {
			const { data, error } = await supabase
				.from("customers")
				.select("id,name")
				.order("name", { ascending: true })
				.limit(200)
			if (!error && data) {
				setCustomers(data as any)
			}
		}
		void loadCustomers()
	}, [supabase])

	const canSubmit = name.trim().length > 0 && customerId.trim().length > 0

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!canSubmit) return
		setSubmitting(true)
		setError(null)
		try {
			const { error } = await supabase
				.from("projects")
				.update({
					name,
					customer_id: customerId,
					customer_name: customerName,
					status,
					stage,
					probability,
					expected_close_date: expectedCloseDate || null,
					notes: notes || null,
				})
				.eq("id", projectId)

			if (error) throw error
			
			// 返回项目详情页
			router.push(`/projects/${projectId}`)
		} catch (err: any) {
			setError(err?.message || "Failed to update project")
		} finally {
			setSubmitting(false)
		}
	}

	if (loading) {
		return (
			<MainLayout>
				<div className="p-8 max-w-3xl mx-auto">
					<div className="text-center py-12">Loading...</div>
				</div>
			</MainLayout>
		)
	}

	return (
		<MainLayout>
			<div className="p-8 max-w-3xl mx-auto">
				<div className="flex items-center justify-between mb-6">
					<div className="flex items-center gap-3">
						<Button variant="outline" onClick={() => router.back()} className="gap-2">
							<ArrowLeft className="h-4 w-4" />
							Back
						</Button>
						<h1 className="text-2xl font-bold">Edit Project</h1>
					</div>
				</div>

				<form onSubmit={handleSubmit} className="bg-white rounded-lg shadow p-6 space-y-5">
					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div className="space-y-2">
							<label className="text-sm font-medium">Project Name</label>
							<Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., UK Expansion" />
						</div>
						<div className="space-y-2">
							<label className="text-sm font-medium">Customer</label>
							<Select
								value={customerId}
								onValueChange={(val) => {
									setCustomerId(val)
									const found = customers.find((c) => c.id === val)
									setCustomerName(found?.name || "")
								}}
							>
								<SelectTrigger>
									<SelectValue placeholder="Select customer" />
								</SelectTrigger>
								<SelectContent>
									{customers.map((c) => (
										<SelectItem key={c.id} value={c.id}>
											{c.name}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div className="space-y-2">
							<label className="text-sm font-medium">Status</label>
							<Select value={status} onValueChange={(val) => setStatus(val)}>
								<SelectTrigger>
									<SelectValue placeholder="Select status" />
								</SelectTrigger>
								<SelectContent>
									{PROJECT_STATUSES.map((s) => (
										<SelectItem key={s} value={s}>
											{s}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<label className="text-sm font-medium">Stage</label>
							<Select
								value={stage}
								onValueChange={(val) => {
									setStage(val)
								}}
							>
								<SelectTrigger>
									<SelectValue placeholder="Select stage" />
								</SelectTrigger>
								<SelectContent>
									{PROJECT_STAGES.map((s) => (
										<SelectItem key={s.value} value={s.value}>
											{s.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>

					<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
						<div className="space-y-2">
							<label className="text-sm font-medium">Due Date</label>
							<Input
								type="date"
								value={expectedCloseDate}
								onChange={(e) => setExpectedCloseDate(e.target.value)}
							/>
						</div>
						<div className="space-y-2">
							<label className="text-sm font-medium">Project Number</label>
							<Input value={projectNumber} disabled />
						</div>
					</div>

					<div className="space-y-2">
						<label className="text-sm font-medium">Notes</label>
						<Textarea
							placeholder="Short description or context..."
							value={notes}
							onChange={(e) => setNotes(e.target.value)}
						/>
					</div>

					{error && (
						<div className="text-sm text-red-600">
							{error}
						</div>
					)}

					<div className="flex justify-end gap-3 pt-2">
						<Button type="button" variant="outline" onClick={() => router.push(`/projects/${projectId}`)}>
							Cancel
						</Button>
						<Button type="submit" className="gap-2" disabled={!canSubmit || submitting}>
							<Save className="h-4 w-4" />
							{submitting ? "Saving..." : "Update Project"}
						</Button>
					</div>
				</form>
			</div>
		</MainLayout>
	)
}
