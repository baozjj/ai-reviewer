import OpenAI from 'openai';
import type {
  ReviewOptions,
  ReviewResult,
  Provider,
  ProviderConfig,
  Language,
} from './types';

/**
 * 不同 AI 提供商的默认配置
 */
const PROVIDER_CONFIGS: Record<Provider, ProviderConfig> = {
  deepseek: {
    baseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-chat',
  },
  openai: {
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4',
  },
  custom: {
    baseUrl: '',
    defaultModel: '',
  },
};

/**
 * 根据语言获取系统提示词
 */
function getSystemPrompt(language: Language, customRules?: string): string {
  const isZh = language === 'zh-CN';

  const basePrompt = isZh
    ? `你是一位严格的代码审查专家。你的任务是审查用户提交的代码变更（Git Diff 格式）。

请从以下维度进行审查：
1. **代码正确性**：检查拼写错误、语法错误、逻辑错误
2. **代码质量**：检查未使用的变量、可优化的逻辑、代码重复
3. **安全性**：检查敏感信息泄露风险（如硬编码的密钥、密码等）

审查要求：
- 只关注本次变更的代码，不要评论未修改的部分
- 反馈要精简、直接、可操作
- 如果代码没有问题，直接说明通过审查

输出格式要求：
- 使用 Markdown 格式
- 在回复的第一行，必须明确标注：【通过】或【不通过】
- 如果不通过，列出具体问题和建议`
    : `You are a strict code review expert. Your task is to review code changes submitted by users (in Git Diff format).

Review dimensions:
1. **Code Correctness**: Check for spelling errors, syntax errors, logic errors
2. **Code Quality**: Check for unused variables, optimizable logic, code duplication
3. **Security**: Check for sensitive information leakage risks (e.g., hardcoded keys, passwords)

Review requirements:
- Focus only on the changed code, do not comment on unmodified parts
- Feedback should be concise, direct, and actionable
- If the code has no issues, simply state it passes the review

Output format:
- Use Markdown format
- On the first line, clearly mark: [PASS] or [FAIL]
- If failed, list specific issues and suggestions`;

  if (customRules) {
    const rulesHeader = isZh ? '\n\n额外审查规则：' : '\n\nAdditional review rules:';
    return basePrompt + rulesHeader + '\n' + customRules;
  }

  return basePrompt;
}

/**
 * 解析 AI 响应，判断是否通过审查
 */
function parseReviewResponse(
  content: string,
  language: Language
): { pass: boolean; reviewText: string } {
  const isZh = language === 'zh-CN';
  const passKeyword = isZh ? '【通过】' : '[PASS]';
  const failKeyword = isZh ? '【不通过】' : '[FAIL]';

  const firstLine = content.split('\n')[0].toUpperCase();
  
  let pass = false;
  if (firstLine.includes(passKeyword) || firstLine.includes('通过') || firstLine.includes('PASS')) {
    pass = !firstLine.includes(failKeyword) && !firstLine.includes('不通过') && !firstLine.includes('FAIL');
  }

  return {
    pass,
    reviewText: content,
  };
}

/**
 * 代码审查主函数
 * @param options 审查配置选项
 * @returns 审查结果
 */
export async function reviewCode(options: ReviewOptions): Promise<ReviewResult> {
  const {
    diff,
    apiKey,
    provider = 'deepseek',
    model,
    apiBaseUrl,
    language = 'zh-CN',
    customRules,
  } = options;

  // 参数校验
  if (!diff || typeof diff !== 'string') {
    return {
      code: 'error',
      pass: false,
      reviewText: language === 'zh-CN' ? '错误：diff 参数不能为空' : 'Error: diff parameter cannot be empty',
    };
  }

  if (!apiKey || typeof apiKey !== 'string') {
    return {
      code: 'error',
      pass: false,
      reviewText: language === 'zh-CN' ? '错误：apiKey 参数不能为空' : 'Error: apiKey parameter cannot be empty',
    };
  }

  // 获取 provider 配置
  const providerConfig = PROVIDER_CONFIGS[provider] || PROVIDER_CONFIGS.custom;
  const baseURL = apiBaseUrl || providerConfig.baseUrl;
  const modelName = model || providerConfig.defaultModel;

  // 校验 custom provider 必须提供 baseUrl 和 model
  if (provider === 'custom' && (!baseURL || !modelName)) {
    return {
      code: 'error',
      pass: false,
      reviewText: language === 'zh-CN'
        ? '错误：使用 custom provider 时，必须提供 apiBaseUrl 和 model 参数'
        : 'Error: apiBaseUrl and model are required when using custom provider',
    };
  }

  try {
    // 创建 OpenAI 客户端（兼容 DeepSeek 等 OpenAI 协议的服务）
    const client = new OpenAI({
      apiKey,
      baseURL,
    });

    // 构建系统提示词
    const systemPrompt = getSystemPrompt(language, customRules);

    // 调用 AI API
    const completion = await client.chat.completions.create({
      model: modelName,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `请审查以下代码变更：\n\n\`\`\`diff\n${diff}\n\`\`\`` },
      ],
      temperature: 0.3,
    });

    const content = completion.choices[0]?.message?.content;

    if (!content) {
      return {
        code: 'error',
        pass: false,
        reviewText: language === 'zh-CN' ? '错误：AI 返回内容为空' : 'Error: AI returned empty content',
      };
    }

    // 解析响应
    const { pass, reviewText } = parseReviewResponse(content, language);

    return {
      code: 'success',
      pass,
      reviewText,
    };
  } catch (error: unknown) {
    // 错误处理：不抛出异常，返回错误结构
    let errorMessage: string;

    if (error instanceof OpenAI.APIError) {
      const status = error.status;
      if (status === 401) {
        errorMessage = language === 'zh-CN' ? '错误：API Key 无效或已过期' : 'Error: Invalid or expired API Key';
      } else if (status === 429) {
        errorMessage = language === 'zh-CN' ? '错误：请求频率超限，请稍后重试' : 'Error: Rate limit exceeded, please retry later';
      } else if (status === 500) {
        errorMessage = language === 'zh-CN' ? '错误：AI 服务内部错误' : 'Error: AI service internal error';
      } else {
        errorMessage = language === 'zh-CN'
          ? `错误：API 请求失败 (${status}): ${error.message}`
          : `Error: API request failed (${status}): ${error.message}`;
      }
    } else if (error instanceof Error) {
      if (error.message.includes('timeout') || error.message.includes('ETIMEDOUT')) {
        errorMessage = language === 'zh-CN' ? '错误：请求超时，请检查网络连接' : 'Error: Request timeout, please check network connection';
      } else {
        errorMessage = language === 'zh-CN'
          ? `错误：${error.message}`
          : `Error: ${error.message}`;
      }
    } else {
      errorMessage = language === 'zh-CN' ? '错误：未知错误' : 'Error: Unknown error';
    }

    return {
      code: 'error',
      pass: false,
      reviewText: errorMessage,
    };
  }
}

// 导出类型
export type { ReviewOptions, ReviewResult, Provider, Language, ReviewCode } from './types';

// 默认导出
export default reviewCode;
