#!/usr/bin/env node

// 加载环境变量
require('dotenv').config({ path: '.env.local' });

const https = require('https');
const http = require('http');

async function testExtractionAPI() {
  console.log('🧪 测试产品提取API...');
  
  try {
    // 首先检查开发服务器是否运行
    console.log('\n🔍 检查开发服务器状态...');
    const serverRunning = await checkServer();
    
    if (!serverRunning) {
      console.log('❌ 开发服务器未运行');
      console.log('💡 请先运行: npm run dev');
      return;
    }
    
    console.log('✅ 开发服务器正在运行');
    
    // 测试API端点
    console.log('\n🚀 测试产品提取API...');
    await testAPI();
    
  } catch (error) {
    console.error('❌ 测试失败:', error.message);
  }
}

async function checkServer() {
  return new Promise((resolve) => {
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/',
      method: 'GET',
      timeout: 5000
    }, (res) => {
      resolve(true);
    });
    
    req.on('error', () => {
      resolve(false);
    });
    
    req.on('timeout', () => {
      resolve(false);
    });
    
    req.end();
  });
}

async function testAPI() {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify({
      document_ids: [],
      quality_threshold: 0.6,
      update_existing: false,
      auto_save: false,
      document_types: []
    });
    
    const req = http.request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/projects/test_project_001/extract-products',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let data = '';
      
      res.on('data', (chunk) => {
        data += chunk;
      });
      
      res.on('end', () => {
        console.log(`📊 API响应状态: ${res.statusCode}`);
        
        try {
          const response = JSON.parse(data);
          console.log('📋 API响应内容:');
          console.log(JSON.stringify(response, null, 2));
          
          if (res.statusCode === 200) {
            console.log('✅ API调用成功');
          } else {
            console.log('⚠️  API返回错误状态');
          }
          
          resolve();
        } catch (parseError) {
          console.log('📄 原始响应:');
          console.log(data);
          resolve();
        }
      });
    });
    
    req.on('error', (error) => {
      reject(error);
    });
    
    req.write(postData);
    req.end();
  });
}

testExtractionAPI();
