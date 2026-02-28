const { reviewCode } = require('./dist/index.js');

const testDiff = `diff --git a/src/app.ts b/src/app.ts
index 1234567..abcdefg 100644
--- a/src/app.ts
+++ b/src/app.ts
@@ -1,5 +1,10 @@
+const password = "admin123";
+const apiKey = "sk-secret-key-12345";
+
 function calculateTotal(items) {
-  let total = 0;
+  let totla = 0;
+  let unusedVar = "test";
   for (const item of items) {
-    total += item.price;
+    totla += item.price;
+    console.log(item);
   }
-  return total;
+  return totla;
 }`;

async function main() {
  console.log('🚀 开始测试 ai-code-reviewer...\n');
  console.log('📝 测试 Diff 内容:');
  console.log(testDiff);
  console.log('\n⏳ 正在调用 AI 进行代码审查...\n');

  const result = await reviewCode({
    diff: testDiff,
    apiKey: 'sk-a4ae6eb62f634202a33b943e2323a5b4',
    provider: 'deepseek',
    language: 'zh-CN',
  });

  console.log('📊 审查结果:');
  console.log('-------------------');
  console.log(`状态: ${result.code}`);
  console.log(`通过: ${result.pass ? '✅ 是' : '❌ 否'}`);
  console.log('\n📋 审查详情:');
  console.log(result.reviewText);
}

main().catch(console.error);
