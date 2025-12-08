#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('Starting batch update of Card styles...\n');

const appPath = path.join(__dirname, '..', 'app');
const componentsPath = path.join(__dirname, '..', 'components');

let totalFiles = 0;
let totalReplacements = 0;

// Recursively get all tsx files
function getTsxFiles(dir) {
  const files = [];
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      files.push(...getTsxFiles(fullPath));
    } else if (item.endsWith('.tsx')) {
      files.push(fullPath);
    }
  }
  
  return files;
}

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const originalContent = content;
  let fileReplacements = 0;
  
  // Exact match patterns - most common variations
  const exactPatterns = [
    '<Card className="rounded-xl border shadow-sm">',
    '<Card className="rounded-xl shadow-sm border border-border">',
    '<Card className="rounded-xl border border-border shadow-sm">',
    '<Card className="border rounded-xl shadow-sm">',
    '<Card className="shadow-sm border rounded-xl">',
    '<Card className="bg-white rounded-xl border shadow-sm">',
    '<Card className="rounded-xl border shadow">',
    '<Card className="rounded-lg border shadow-sm">',
  ];
  
  for (const pattern of exactPatterns) {
    const count = (content.match(new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
    content = content.replace(new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '<Card>');
    fileReplacements += count;
  }
  
  // Pattern 3: Other variants containing rounded and border
  const pattern3 = /<Card\s+className="([^"]*(?:rounded-xl|rounded-lg|rounded-2xl)[^"]*(?:border|shadow)[^"]*)"/g;
  content = content.replace(pattern3, (match, classes) => {
    // Remove these styles
    let newClasses = classes
      .replace(/\brounded-xl\b/g, '')
      .replace(/\brounded-lg\b/g, '')
      .replace(/\brounded-2xl\b/g, '')
      .replace(/\bborder\b(?!-)/g, '')  // Remove border but keep border-dashed etc.
      .replace(/\bborder-border\b/g, '')
      .replace(/\bshadow-sm\b/g, '')
      .replace(/\bshadow-md\b/g, '')
      .replace(/\bbg-white\b/g, '')
      .replace(/\bbg-card\b/g, '');
    
    // Clean up extra spaces
    newClasses = newClasses.replace(/\s+/g, ' ').trim();
    
    if (newClasses === '') {
      return '<Card>';
    } else {
      return `<Card className="${newClasses}">`;
    }
  });
  
  // If content changed, save file
  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    totalFiles++;
    const relativePath = path.relative(path.join(__dirname, '..'), filePath);
    console.log(`✓ Updated: ${relativePath}`);
    if (fileReplacements > 0) {
      console.log(`  Replaced ${fileReplacements} exact matches`);
      totalReplacements += fileReplacements;
    }
  }
}

// Process all files
try {
  const files = [
    ...getTsxFiles(appPath),
    ...getTsxFiles(componentsPath)
  ];
  
  console.log(`Found ${files.length} tsx files\n`);
  
  files.forEach(processFile);
  
  console.log('\n✅ Done!');
  console.log(`Updated ${totalFiles} files`);
  if (totalReplacements > 0) {
    console.log(`Replaced ${totalReplacements} instances`);
  }
} catch (error) {
  console.error('Error:', error.message);
  process.exit(1);
}
