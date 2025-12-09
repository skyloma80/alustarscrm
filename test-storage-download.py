import requests
import os

# Supabase 配置
SUPABASE_URL = "http://127.0.0.1:54321"
SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0"

# 测试文件路径
file_path = "EEG/456/quotations/QUO-2025-00002/Quotation-QUO-2025-00002-en.pdf"
bucket_id = "documents"

# Storage API URL
storage_url = f"{SUPABASE_URL}/storage/v1/object/{bucket_id}/{file_path}"

print(f"🔍 测试下载文件")
print(f"URL: {storage_url}")
print(f"=" * 80)

# 测试 1: 不带认证
print("\n📝 测试 1: 不带认证")
try:
    response = requests.get(storage_url, timeout=10)
    print(f"状态码: {response.status_code}")
    print(f"响应头: {dict(response.headers)}")
    if response.status_code == 200:
        print(f"✅ 成功! 文件大小: {len(response.content)} 字节")
        # 保存文件
        with open("test-download.pdf", "wb") as f:
            f.write(response.content)
        print(f"✅ 文件已保存为 test-download.pdf")
    else:
        print(f"❌ 失败!")
        print(f"响应内容: {response.text[:500]}")
except Exception as e:
    print(f"❌ 错误: {str(e)}")

# 测试 2: 带 anon key
print("\n📝 测试 2: 带 anon key")
headers = {
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": f"Bearer {SUPABASE_ANON_KEY}"
}
try:
    response = requests.get(storage_url, headers=headers, timeout=10)
    print(f"状态码: {response.status_code}")
    print(f"响应头: {dict(response.headers)}")
    if response.status_code == 200:
        print(f"✅ 成功! 文件大小: {len(response.content)} 字节")
        with open("test-download-auth.pdf", "wb") as f:
            f.write(response.content)
        print(f"✅ 文件已保存为 test-download-auth.pdf")
    else:
        print(f"❌ 失败!")
        print(f"响应内容: {response.text[:500]}")
except Exception as e:
    print(f"❌ 错误: {str(e)}")

# 测试 3: 检查文件是否存在（使用 list API）
print("\n📝 测试 3: 列出文件")
list_url = f"{SUPABASE_URL}/storage/v1/object/list/{bucket_id}"
payload = {
    "prefix": "EEG/456/quotations/QUO-2025-00002/",
    "limit": 10
}
headers = {
    "apikey": SUPABASE_ANON_KEY,
    "Authorization": f"Bearer {SUPABASE_ANON_KEY}",
    "Content-Type": "application/json"
}
try:
    response = requests.post(list_url, json=payload, headers=headers, timeout=10)
    print(f"状态码: {response.status_code}")
    if response.status_code == 200:
        files = response.json()
        print(f"✅ 找到 {len(files)} 个文件:")
        for file in files:
            print(f"  - {file.get('name', 'N/A')} ({file.get('metadata', {}).get('size', 'N/A')} 字节)")
    else:
        print(f"❌ 失败!")
        print(f"响应内容: {response.text[:500]}")
except Exception as e:
    print(f"❌ 错误: {str(e)}")

print("\n" + "=" * 80)
print("✅ 测试完成")
