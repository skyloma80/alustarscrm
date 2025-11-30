'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { MainLayout } from '@/components/layout/main-layout';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { RFQAgentConfig } from '@/components/rfq/rfq-agent-config';
import { RFQRecord } from '@/lib/types/rfq';

export default function RFQAIConfigPage() {
  const params = useParams();
  const router = useRouter();
  const [rfq, setRfq] = useState<RFQRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (params?.id) {
      loadRFQ();
    }
  }, [params?.id]);

  const loadRFQ = async () => {
    try {
      const res = await fetch(`/api/rfqs/${params?.id}`);
      if (!res.ok) throw new Error('Failed to load RFQ');
      
      const data = await res.json();
      setRfq(data);
    } catch (error) {
      console.error('Error loading RFQ:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <MainLayout>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">加载中...</p>
          </div>
        </div>
      </MainLayout>
    );
  }

  if (!rfq) {
    return (
      <MainLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">未找到 RFQ 数据</p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="container mx-auto py-6 max-w-4xl">
        {/* 返回按钮 */}
        <Button
          variant="ghost"
          size="sm"
          onClick={() => router.push(`/rfqs/${params?.id}`)}
          className="mb-6"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          返回 RFQ 详情
        </Button>

        {/* AI Agent 配置组件 */}
        <RFQAgentConfig
          rfqId={rfq.id}
          rfqNumber={rfq.rfq_number}
          rfqTitle={`RFQ for ${(rfq as any).projects?.name || 'Project'}`}
          initialConfig={(rfq as any).agent_config}
        />
      </div>
    </MainLayout>
  );
}
