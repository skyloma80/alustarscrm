/**
 * 邮箱验证工具
 */

/**
 * 基础邮箱格式验证
 */
export function isValidEmailFormat(email: string): boolean {
  if (!email) return false;
  
  // RFC 5322 简化正则
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

/**
 * 高级邮箱验证（检查常见错误）
 */
export function validateEmail(email: string): { valid: boolean; error?: string } {
  const trimmedEmail = email.trim();
  
  // 1. 基础格式验证
  if (!trimmedEmail) {
    return { valid: false, error: '邮箱不能为空' };
  }
  
  if (!isValidEmailFormat(trimmedEmail)) {
    return { valid: false, error: '邮箱格式不正确' };
  }
  
  // 2. 长度检查
  if (trimmedEmail.length > 254) {
    return { valid: false, error: '邮箱地址过长' };
  }
  
  const [localPart, domain] = trimmedEmail.split('@');
  
  // 3. 本地部分检查
  if (localPart.length > 64) {
    return { valid: false, error: '邮箱用户名部分过长' };
  }
  
  // 4. 域名检查
  if (!domain || domain.length < 3) {
    return { valid: false, error: '邮箱域名不完整' };
  }
  
  // 5. 检查常见拼写错误
  const commonTypos: Record<string, string> = {
    'gmial.com': 'gmail.com',
    'gmai.com': 'gmail.com',
    'yahooo.com': 'yahoo.com',
    'hotmial.com': 'hotmail.com',
    '163.cm': '163.com',
    'qq.cm': 'qq.com',
  };
  
  const suggestedDomain = commonTypos[domain.toLowerCase()];
  if (suggestedDomain) {
    return { 
      valid: false, 
      error: `邮箱域名可能有误，您是否想输入 ${localPart}@${suggestedDomain}？` 
    };
  }
  
  // 6. 检查常见无效域名
  const invalidDomains = [
    'example.com',
    'test.com',
    'localhost',
    'domain.com',
    'email.com',
  ];
  
  if (invalidDomains.includes(domain.toLowerCase())) {
    return { valid: false, error: '请输入真实的邮箱地址' };
  }
  
  // 7. 检查是否包含空格或特殊字符
  if (/\s/.test(trimmedEmail)) {
    return { valid: false, error: '邮箱地址不能包含空格' };
  }
  
  // 8. 检查连续的点号
  if (localPart.includes('..') || domain.includes('..')) {
    return { valid: false, error: '邮箱地址格式错误（不能包含连续的点号）' };
  }
  
  // 9. 检查域名是否有TLD
  const domainParts = domain.split('.');
  if (domainParts.length < 2 || domainParts[domainParts.length - 1].length < 2) {
    return { valid: false, error: '邮箱域名不完整（缺少顶级域名）' };
  }
  
  return { valid: true };
}

/**
 * 批量验证邮箱
 */
export function validateEmails(emails: string[]): {
  valid: string[];
  invalid: Array<{ email: string; error: string }>;
} {
  const valid: string[] = [];
  const invalid: Array<{ email: string; error: string }> = [];
  
  emails.forEach(email => {
    const result = validateEmail(email);
    if (result.valid) {
      valid.push(email.trim());
    } else {
      invalid.push({ email, error: result.error || '邮箱无效' });
    }
  });
  
  return { valid, invalid };
}

/**
 * 从文本中提取邮箱地址
 */
export function extractEmails(text: string): string[] {
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  return text.match(emailRegex) || [];
}

/**
 * 检查邮箱是否可能是临时邮箱
 */
export function isDisposableEmail(email: string): boolean {
  const disposableDomains = [
    'tempmail.com',
    '10minutemail.com',
    'guerrillamail.com',
    'mailinator.com',
    'throwaway.email',
  ];
  
  const domain = email.split('@')[1]?.toLowerCase();
  return disposableDomains.includes(domain);
}

/**
 * 格式化邮箱地址（去除空格，转小写）
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
