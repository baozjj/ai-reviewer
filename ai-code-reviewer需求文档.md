# AI Code Reviewer SDK 需求文档

## 角色设定

你是一名资深的 Node.js 开源库开发者。我是一名产品经理，现在需要你开发一个名为 ai-code-reviewer 的通用 npm 包。

## 项目目标

创建一个轻量级的、与框架无关的 Node.js SDK，用于将代码变更内容（Git Diff）发送给 AI 进行审查，并返回审查结果。该包将被集成到前端项目的 Git Hook 脚本或 CI/CD 流程中。

## 核心需求 (Functional Requirements)

### 核心导出

导出一个异步函数（例如 reviewCode），作为调用的主入口。

### 输入参数设计

该函数需要接收一个配置对象，包含以下字段：

- **diff** (Required, string): 需要审查的代码差异文本（通常来自 git diff）
- **apiKey** (Required, string): AI 服务的 API Key
- **provider** (Optional, string): AI 提供商，默认为 deepseek。
- **model** (Optional, string): 指定模型名称（如 gpt-4）。如果不传，根据 provider 使用默认推荐模型
- **apiBaseUrl** (Optional, string): 自定义 API 接口地址（用于 custom 模式或代理）
- **language** (Optional, string): 审查结果的语言，默认为中文 `zh-CN`
- **customRules** (Optional, string): 用户自定义的审查规则（例如："检查是否包含 console.log"，"必须使用 TypeScript"等），这将追加到 System Prompt 中

## 内部逻辑 (Business Logic)

### Prompt 工程

内置一套经过优化的 System Prompt，角色设定为"严格的代码审查专家"。

### 审查维度

- **代码正确性**（低级拼写错误、语法错误）
- **代码质量**（未使用的变量、能够优化的逻辑）
- **安全性**（敏感信息泄露风险）

### API 交互

使用 openai 官方 SDK 封装请求（因为 DeepSeek 兼容 OpenAI 协议），确保兼容性。

### 错误处理

如果 API 调用失败（如 401、500、超时），不应抛出导致程序崩溃的异常，而是返回包含错误信息的特定结构。

## 输出结构

函数应返回一个 Promise，解析为如下对象结构：

- **code** : 接口成功失败状态
- **pass** (boolean): AI 是否认为代码通过审查（无严重问题）
- **reviewText** (string): AI 返回的完整 Markdown 格式建议，内容最精简

## 技术栈与约束 (Technical Constraints)

- 使用 TypeScript 编写，必须提供完整的 `.d.ts` 类型定义文件（这对开发者体验至关重要）
- 构建工具使用 `tsup` 或 `tsc`，支持生成 ESM (import) 和 CJS (require) 两种格式
- 依赖最小化：除了 openai SDK 外，尽量不要引入沉重的第三方库
- 代码风格：清晰、注释完善，符合工程化标准

## 交付物

请提供完整的项目代码结构，包括：

- `src/index.ts`（核心逻辑）
- `src/types.ts`（类型定义）
- `package.json`（包含依赖和 build 脚本）
- `tsconfig.json` 配置
