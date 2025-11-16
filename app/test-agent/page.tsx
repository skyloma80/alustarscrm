"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MainLayout } from "@/components/layout/main-layout";
import { Bot, Send, Loader2, Paperclip, X } from "lucide-react";

export default function TestAgentPage() {
  const [input, setInput] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileSummary, setFileSummary] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setIsLoading(true);
    setResponse("");
    setFileSummary(null);

    try {
      const formData = new FormData();
      formData.append("message", input);
      if (selectedFile) {
        formData.append("file", selectedFile);
      }

      const res = await fetch("/api/test-agent", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }

      const data = await res.json();
      setResponse(data.response || "No response received");
      if (data.file_summary?.preview) {
        setFileSummary(data.file_summary.preview as string);
      } else {
        setFileSummary(null);
      }
    } catch (error) {
      console.error("Error calling test agent:", error);
      setResponse(`Error: ${error instanceof Error ? error.message : "Unknown error"}`);
    } finally {
      setIsLoading(false);
      setSelectedFile(null);
      (document.getElementById("file-upload") as HTMLInputElement | null)?.value &&
        ((document.getElementById("file-upload") as HTMLInputElement).value = "");
    }
  };

  return (
    <MainLayout>
      <div className="container mx-auto py-6 space-y-6">
        <div className="flex items-center gap-2">
          <Bot className="h-8 w-8 text-blue-600" />
          <h1 className="text-3xl font-bold">AI Agent 测试</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 输入区域 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="h-5 w-5" />
                发送消息给AI Agent
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="message" className="block text-sm font-medium mb-2">
                    测试消息
                  </label>
                  <Textarea
                    id="message"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="输入要发送给AI Agent的消息..."
                    rows={4}
                    className="w-full"
                  />
                </div>
                <div className="space-y-2">
                  <label htmlFor="file-upload" className="block text-sm font-medium">
                    附件（可选）
                  </label>
                  <Input
                    id="file-upload"
                    type="file"
                    accept=".xlsx,.xls,.csv,.txt,.json,.pdf,.doc,.docx"
                    onChange={(event) => {
                      const file = event.target.files?.[0] || null;
                      setSelectedFile(file);
                    }}
                  />
                  {selectedFile && (
                    <div className="flex items-center justify-between rounded-md border bg-muted/50 px-3 py-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <Paperclip className="h-4 w-4" />
                        <div>
                          <p className="font-medium text-foreground">{selectedFile.name}</p>
                          <p className="text-xs">
                            {(selectedFile.size / 1024).toFixed(1)} KB · {selectedFile.type || "未知类型"}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFile(null);
                          setFileSummary(null);
                          const inputEl = document.getElementById("file-upload") as HTMLInputElement | null;
                          if (inputEl) inputEl.value = "";
                        }}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">
                    提交后，服务器会读取附件内容并附加到提示词中，便于AI进行解析。
                  </p>
                </div>
                <Button 
                  type="submit" 
                  disabled={isLoading || !input.trim()}
                  className="w-full"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      处理中...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      发送消息
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* 响应区域 */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                AI Agent 响应
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="min-h-[200px] p-4 bg-gray-50 rounded-lg border">
                {isLoading ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
                    <span className="ml-2 text-gray-600">AI正在处理您的请求...</span>
                  </div>
                ) : response ? (
                  <div className="space-y-4">
                    <pre className="whitespace-pre-wrap text-sm">{response}</pre>
                    {fileSummary && (
                      <div className="rounded-md border border-dashed border-blue-200 bg-blue-50/60 p-3 text-xs text-blue-700">
                        <p className="font-semibold text-blue-800">📎 解析到的附件摘要</p>
                        <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap">{fileSummary}</pre>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">AI响应将显示在这里...</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* 使用说明 */}
        <Card>
          <CardHeader>
            <CardTitle>使用说明</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm text-gray-600">
              <p>• 这是一个简单的AI Agent测试页面</p>
              <p>• 在左侧输入框中输入任何消息</p>
              <p>• 点击"发送消息"按钮将消息发送给测试AI Agent</p>
              <p>• AI Agent的响应将显示在右侧区域</p>
              <p>• 可以用来测试AI Agent的连接和响应功能</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </MainLayout>
  );
}
