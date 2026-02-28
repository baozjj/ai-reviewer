/**
 * AI 提供商类型
 */
export type Provider = 'openai' | 'deepseek' | 'custom';

/**
 * 支持的语言类型
 */
export type Language = 'zh-CN' | 'en-US';

/**
 * reviewCode 函数的输入配置
 */
export interface ReviewOptions {
  /**
   * 需要审查的代码差异文本（通常来自 git diff）
   */
  diff: string;

  /**
   * AI 服务的 API Key
   */
  apiKey: string;

  /**
   * AI 提供商，默认为 'deepseek'
   */
  provider?: Provider;

  /**
   * 指定模型名称（如 gpt-4）。如果不传，根据 provider 使用默认推荐模型
   */
  model?: string;

  /**
   * 自定义 API 接口地址（用于 custom 模式或代理）
   */
  apiBaseUrl?: string;

  /**
   * 审查结果的语言，默认为 'zh-CN'
   */
  language?: Language;

  /**
   * 用户自定义的审查规则，将追加到 System Prompt 中
   */
  customRules?: string;
}

/**
 * 审查结果状态码
 */
export type ReviewCode = 'success' | 'error';

/**
 * reviewCode 函数的返回结果
 */
export interface ReviewResult {
  /**
   * 接口成功失败状态
   */
  code: ReviewCode;

  /**
   * AI 是否认为代码通过审查（无严重问题）
   */
  pass: boolean;

  /**
   * AI 返回的完整 Markdown 格式建议，内容最精简
   */
  reviewText: string;
}

/**
 * 不同 provider 的默认配置
 */
export interface ProviderConfig {
  baseUrl: string;
  defaultModel: string;
}
