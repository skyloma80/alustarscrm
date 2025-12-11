// 检查环境变量
console.log('\n=== 环境变量检查 ===\n');
console.log('NEXT_PUBLIC_SUPABASE_URL:', process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log('NEXT_PUBLIC_SUPABASE_URL_LAN:', process.env.NEXT_PUBLIC_SUPABASE_URL_LAN);
console.log('NEXT_PUBLIC_SUPABASE_URL_EXTERNAL:', process.env.NEXT_PUBLIC_SUPABASE_URL_EXTERNAL);
console.log('NEXT_PUBLIC_SUPABASE_ANON_KEY:', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? '已设置 (长度: ' + process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length + ')' : '未设置');
console.log('\n==================\n');
