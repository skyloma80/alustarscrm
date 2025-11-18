"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";
import { COST_CATEGORIES } from "./cost-budget-card";

const CURRENCIES = ["CNY", "USD", "EUR", "GBP", "JPY"];

interface AddCostItemDialogProps {
  projectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function AddCostItemDialog({
  projectId,
  open,
  onOpenChange,
  onSuccess,
}: AddCostItemDialogProps) {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    category: "",
    item_name: "",
    cost_item_code: "",
    estimated_amount: "",
    currency: "CNY",
    unit: "",
    requires_inquiry: false,
    notes: "",
  });

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const supabase = createClient();

      // 先尝试通过ID查询，如果失败再通过project_number查询
      let project = await supabase
        .from("projects")
        .select("id")
        .eq("id", projectId)
        .single();

      // 如果通过ID查询失败，尝试通过project_number查询
      if (project.error) {
        project = await supabase
          .from("projects")
          .select("id")
          .eq("project_number", projectId)
          .single();
      }

      if (project.error || !project.data) {
        throw new Error("项目不存在: " + project.error?.message);
      }

      const { error } = await supabase.from("cost_budget_items").insert({
        project_id: project.data.id,
        ...formData,
        estimated_amount: parseFloat(formData.estimated_amount),
      });

      if (error) throw error;

      toast.success("费用项已添加");
      onOpenChange(false);
      resetForm();
      onSuccess();
    } catch (error: any) {
      console.error("添加失败:", error);
      toast.error("添加失败: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setFormData({
      category: "",
      item_name: "",
      cost_item_code: "",
      estimated_amount: "",
      currency: "CNY",
      unit: "",
      requires_inquiry: false,
      notes: "",
    });
  };

  const isValid =
    formData.category &&
    formData.item_name &&
    formData.cost_item_code &&
    formData.estimated_amount &&
    parseFloat(formData.estimated_amount) > 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>添加费用项</DialogTitle>
          <DialogDescription>手动添加新的费用项到预算中</DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>费用分类 *</Label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData({ ...formData, category: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="选择分类" />
              </SelectTrigger>
              <SelectContent>
                {COST_CATEGORIES.map((cat) => (
                  <SelectItem key={cat.value} value={cat.value}>
                    {cat.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>费用代码 *</Label>
            <Input
              value={formData.cost_item_code}
              onChange={(e) =>
                setFormData({ ...formData, cost_item_code: e.target.value.toUpperCase() })
              }
              placeholder="如: FREIGHT_SEA"
            />
          </div>

          <div className="col-span-2 space-y-2">
            <Label>费用名称 *</Label>
            <Input
              value={formData.item_name}
              onChange={(e) => setFormData({ ...formData, item_name: e.target.value })}
              placeholder="如: 海运费"
            />
          </div>

          <div className="space-y-2">
            <Label>预估金额 *</Label>
            <Input
              type="number"
              step="0.01"
              min="0"
              value={formData.estimated_amount}
              onChange={(e) =>
                setFormData({ ...formData, estimated_amount: e.target.value })
              }
              placeholder="0.00"
            />
          </div>

          <div className="space-y-2">
            <Label>币种 *</Label>
            <Select
              value={formData.currency}
              onValueChange={(value) => setFormData({ ...formData, currency: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((currency) => (
                  <SelectItem key={currency} value={currency}>
                    {currency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>单位</Label>
            <Input
              value={formData.unit}
              onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
              placeholder="如: 票、柜、kg"
            />
          </div>

          <div className="flex items-center space-x-2 pt-7">
            <input
              type="checkbox"
              id="requires_inquiry"
              checked={formData.requires_inquiry}
              onChange={(e) =>
                setFormData({ ...formData, requires_inquiry: e.target.checked })
              }
              className="rounded border-gray-300"
            />
            <Label htmlFor="requires_inquiry" className="cursor-pointer">
              需要询价
            </Label>
          </div>

          <div className="col-span-2 space-y-2">
            <Label>备注</Label>
            <Textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="费用说明、计算依据等"
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => {
              onOpenChange(false);
              resetForm();
            }}
            disabled={loading}
          >
            取消
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid || loading}>
            {loading ? "添加中..." : "添加"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
