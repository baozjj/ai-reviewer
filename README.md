# ai-code-reviewer

一个轻量级的 Node.js SDK，用于将代码变更内容（Git Diff）发送给 AI 进行审查。

## 安装

```bash
npm install ai-code-reviewer
```

## 使用方法

```typescript
import { reviewCode } from "ai-code-reviewer";

const result = await reviewCode({
  diff: `diff --git a/src/index.ts b/src/index.ts
index 1234567..abcdefg 100644
--- a/src/index.ts
+++ b/src/index.ts
@@ -1,3 +1,4 @@
+const password = "123456";
 function hello() {
   console.log("Hello World");
 }`,
  apiKey: "your-api-key",
  provider: "deepseek", // 可选，默认 deepseek
  language: "zh-CN", // 可选，默认中文
});

console.log(result);
// {
//   code: 'success',
//   pass: false,
//   reviewText: '【不通过】\n\n发现以下问题：\n1. 硬编码密码存在安全风险...'
// }
```

## API

### reviewCode(options)

#### 参数

| 参数          | 类型                                 | 必填 | 默认值                 | 说明                                    |
| ------------- | ------------------------------------ | ---- | ---------------------- | --------------------------------------- |
| `diff`        | `string`                             | ✅   | -                      | 需要审查的代码差异文本（Git Diff 格式） |
| `apiKey`      | `string`                             | ✅   | -                      | AI 服务的 API Key                       |
| `provider`    | `'openai' \| 'deepseek' \| 'custom'` | ❌   | `'deepseek'`           | AI 提供商                               |
| `model`       | `string`                             | ❌   | 根据 provider 自动选择 | 指定模型名称                            |
| `apiBaseUrl`  | `string`                             | ❌   | 根据 provider 自动选择 | 自定义 API 接口地址                     |
| `language`    | `'zh-CN' \| 'en-US'`                 | ❌   | `'zh-CN'`              | 审查结果的语言                          |
| `customRules` | `string`                             | ❌   | -                      | 自定义审查规则                          |

#### 返回值

```typescript
interface ReviewResult {
  code: "success" | "error"; // 接口状态
  pass: boolean; // 是否通过审查
  reviewText: string; // AI 返回的 Markdown 格式建议
}
```

## 支持的 Provider

| Provider   | 默认模型        | API 地址                    |
| ---------- | --------------- | --------------------------- |
| `deepseek` | `deepseek-chat` | `https://api.deepseek.com`  |
| `openai`   | `gpt-4`         | `https://api.openai.com/v1` |
| `custom`   | 需手动指定      | 需手动指定                  |

## 自定义审查规则

```typescript
const result = await reviewCode({
  diff: "...",
  apiKey: "your-api-key",
  customRules: `
    - 禁止使用 console.log
    - 必须使用 TypeScript 类型注解
    - 变量命名必须使用 camelCase
  `,
});
```

## 在 Git Hook 中使用

```bash
#!/bin/sh
# .husky/pre-commit

DIFF=$(git diff --cached)

node -e "
const { reviewCode } = require('ai-code-reviewer');

(async () => {
  const result = await reviewCode({
    diff: process.env.DIFF,
    apiKey: process.env.AI_API_KEY,
  });

  if (!result.pass) {
    console.log(result.reviewText);
    process.exit(1);
  }
})();
"
```

## License

MIT
