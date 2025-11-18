"use client";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Lock, Trash2, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "sonner";

interface CostItem {
  id: string;
  cost_item_code: string;
  item_name: string;
  category: string;
  estimated_amount: number;
  actual_amount?: number;
  currency: string;
  unit?: string;
  is_locked: boolean;
  requires_inquiry: boolean;
  notes?: string;
  source_type?: string;
}

interface CostItemListProps {
  items: CostItem[];
  onRefresh: () => void;
}

export function CostItemList({ items, onRefresh }: CostItemListProps) {
  const handleDelete = async (id: string) => {
    if (!confirm("确定要删除这个费用项吗？")) return;

    try {
      const supabase = createClient();
      const { error } = await supabase.from("cost_budget_items").delete().eq("id", id);

      if (error) throw error;

      toast.success("费用项已删除");
      onRefresh();
    } catch (error: any) {
      console.error("删除失败:", error);
      toast.error("删除失败: " + error.message);
    }
  };

  if (items.length === 0) {
    return (
      <div className="text-center py-8 text-gray-400">
        <AlertCircle className="h-8 w-8 mx-auto mb-2" />
        <p>暂无费用项</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 transition-colors"
        >
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium">{item.item_name}</span>
              <Badge variant="outline" className="text-xs">
                {item.cost_item_code}
              </Badge>
              {item.is_locked && <Lock className="h-3 w-3 text-gray-400" />}
              {item.requires_inquiry && (
                <Badge variant="secondary" className="text-xs">
                  需询价
                </Badge>
              )}
              {item.source_type === "ai_generated" && (
                <Badge variant="default" className="text-xs">
                  AI生成
                </Badge>
              )}
            </div>
            {item.notes && (
              <p className="text-sm text-gray-500 mt-1 line-clamp-2">{item.notes}</p>
            )}
          </div>
          <div className="flex items-center gap-4 ml-4">
            <div className="text-right min-w-[120px]">
              <div className="font-semibold">
                {item.currency} {item.estimated_amount.toLocaleString()}
              </div>
              {item.actual_amount && (
                <div className="text-sm text-gray-500">
                  实际: {item.currency} {item.actual_amount.toLocaleString()}
                </div>
              )}
              {item.unit && (
                <div className="text-xs text-gray-400">单位: {item.unit}</div>
              )}
            </div>
            {!item.is_locked && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(item.id)}
              >
                <Trash2 className="h-4 w-4 text-red-500" />
              </Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
