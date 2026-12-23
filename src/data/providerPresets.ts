import type { ProviderConfig, ProviderSettings, ProviderType } from '../types'

export interface VendorPreset {
  id: ProviderType
  shortName: string
  name: string
  description: string
  authLabel: string
  docsUrl: string
  config: Omit<ProviderConfig, 'id' | 'apiKey'>
}

export function createDefaultProviderSettings(): ProviderSettings {
  return {
    doubao: {
      modelSeries: 'seedream-5-pro',
      sizeMode: 'preset',
      resolution: '2K',
      customSize: '2048x2048',
      optimizePromptMode: 'standard',
      outputFormat: 'jpeg',
      responseFormat: 'url',
      sequentialImageGeneration: 'disabled',
      maxImages: 4,
      stream: false,
      webSearch: false,
      watermark: true,
    },
    gemini: {
      imageSize: '2K',
      aspectRatio: '4:3',
      googleSearch: false,
    },
    dashscope: {
      workspaceId: '',
      size: '2K',
      imageCount: 1,
      watermark: true,
      thinkingMode: true,
    },
    imageCount: 1,
    watermark: true,
  }
}

const baseConfig = {
  persistSecret: false,
  enabled: true,
  customHeaders: '{}',
  customBodyTemplate: '{}',
}

export const vendorPresets: VendorPreset[] = [
  {
    id: 'doubao-seedream',
    shortName: '豆包',
    name: '火山方舟 · Seedream',
    description: '深度支持 5.0 Pro/Lite、4.5、4.0，含组图、尺寸、流式与联网能力约束。',
    authLabel: 'Ark API Key',
    docsUrl: 'https://www.volcengine.com/docs/82379/1541523',
    config: {
      ...baseConfig,
      name: '豆包 Seedream',
      type: 'doubao-seedream',
      baseUrl: 'https://ark.cn-beijing.volces.com/api/v3/images/generations',
      model: '',
      settings: createDefaultProviderSettings(),
    },
  },
  {
    id: 'dashscope-wan',
    shortName: '万相',
    name: '阿里云百炼 · Wan',
    description: 'Wan 2.7 图像生成与编辑，提交异步任务后自动轮询结果。',
    authLabel: 'DashScope API Key',
    docsUrl: 'https://help.aliyun.com/zh/model-studio/wan-image-generation-api-reference',
    config: {
      ...baseConfig,
      name: '通义万相 2.7',
      type: 'dashscope-wan',
      baseUrl: 'https://{WorkspaceId}.cn-beijing.maas.aliyuncs.com/api/v1/services/aigc/image-generation/generation',
      model: 'wan2.7-image-pro',
      settings: createDefaultProviderSettings(),
    },
  },
  {
    id: 'gemini',
    shortName: 'Gemini',
    name: 'Google · Gemini Image',
    description: '原生 generateContent 图像模型，支持画幅、分辨率和 Google Search。',
    authLabel: 'Gemini API Key',
    docsUrl: 'https://ai.google.dev/gemini-api/docs/image-generation',
    config: {
      ...baseConfig,
      name: 'Gemini Image',
      type: 'gemini',
      baseUrl: 'https://generativelanguage.googleapis.com/v1/models/{model}:generateContent',
      model: 'gemini-3.1-flash-image',
      settings: createDefaultProviderSettings(),
    },
  },
  {
    id: 'baidu-qianfan',
    shortName: '千帆',
    name: '百度智能云 · 千帆',
    description: '通用图像生成 v2 接口，模型名从千帆服务详情中获取。',
    authLabel: 'Qianfan API Key',
    docsUrl: 'https://cloud.baidu.com/doc/qianfan-api/s/8m7u6un8a',
    config: {
      ...baseConfig,
      name: '百度千帆生图',
      type: 'baidu-qianfan',
      baseUrl: 'https://qianfan.baidubce.com/v2/images/generations',
      model: '',
      settings: createDefaultProviderSettings(),
    },
  },
  {
    id: 'tencent-hunyuan',
    shortName: '混元',
    name: '腾讯云 · 混元生图',
    description: '使用腾讯云 OpenAI 兼容入口，便于与通用图像接口快速切换。',
    authLabel: 'TokenHub API Key',
    docsUrl: 'https://cloud.tencent.com/document/product/1668/129429',
    config: {
      ...baseConfig,
      name: '腾讯混元生图',
      type: 'tencent-hunyuan',
      baseUrl: 'https://api.cloudai.tencent.com/v1/images/generations',
      model: '',
      settings: createDefaultProviderSettings(),
    },
  },
  {
    id: 'openai-compatible',
    shortName: '兼容',
    name: 'OpenAI-compatible',
    description: '适合企业网关、第三方聚合平台和自建兼容服务。',
    authLabel: 'API Key',
    docsUrl: '',
    config: {
      ...baseConfig,
      name: '企业图像网关',
      type: 'openai-compatible',
      baseUrl: '',
      model: '',
      settings: createDefaultProviderSettings(),
    },
  },
  {
    id: 'custom',
    shortName: '自定义',
    name: '自定义 HTTP',
    description: '保留完全自定义的 URL、请求头和请求体覆写。',
    authLabel: 'API Key',
    docsUrl: '',
    config: {
      ...baseConfig,
      name: '自定义图像 API',
      type: 'custom',
      baseUrl: '',
      model: '',
      settings: createDefaultProviderSettings(),
    },
  },
]

export function createProviderFromPreset(type: ProviderType, id: string = crypto.randomUUID()): ProviderConfig {
  const preset = vendorPresets.find((item) => item.id === type) ?? vendorPresets[vendorPresets.length - 1]
  return {
    id,
    apiKey: '',
    ...structuredClone(preset.config),
  }
}

export function normalizeProvider(provider: ProviderConfig): ProviderConfig {
  const defaults = createDefaultProviderSettings()
  return {
    ...provider,
    settings: {
      ...defaults,
      ...(provider.settings ?? {}),
      doubao: { ...defaults.doubao, ...(provider.settings?.doubao ?? {}) },
      gemini: { ...defaults.gemini, ...(provider.settings?.gemini ?? {}) },
      dashscope: { ...defaults.dashscope, ...(provider.settings?.dashscope ?? {}) },
    },
  }
}
