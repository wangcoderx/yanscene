export type ViewName = 'studio' | 'presets' | 'providers' | 'history' | 'compliance'

export type VisualStyle = 'photo' | 'comic' | 'clay' | 'print'
export type PersonMode = 'off' | 'upload' | 'authorized-library'
export type ProviderType =
  | 'doubao-seedream'
  | 'dashscope-wan'
  | 'gemini'
  | 'baidu-qianfan'
  | 'tencent-hunyuan'
  | 'openai-compatible'
  | 'custom'
export type JobStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'dry-run'
export type DoubaoModelSeries = 'seedream-5-pro' | 'seedream-5-lite' | 'seedream-4.5' | 'seedream-4.0'

export interface StudioDraft {
  word: string
  meaning: string
  homophone: string
  memoryBridge: string
  setting: string
  action: string
  visualStyle: VisualStyle
  humorLevel: number
  realism: number
  aspectRatio: '1:1' | '4:3' | '3:4' | '16:9'
  personMode: PersonMode
  referenceImage: string
  additionalReferenceImages: string[]
  portraitAuthorized: boolean
  oversizedHead: boolean
  showText: boolean
  negativePrompt: string
}

export interface DoubaoSettings {
  modelSeries: DoubaoModelSeries
  sizeMode: 'preset' | 'custom'
  resolution: '1K' | '1.5K' | '2K' | '3K' | '4K'
  customSize: string
  optimizePromptMode: 'standard' | 'fast'
  outputFormat: 'jpeg' | 'png'
  responseFormat: 'url' | 'b64_json'
  sequentialImageGeneration: 'disabled' | 'auto'
  maxImages: number
  stream: boolean
  webSearch: boolean
  watermark: boolean
}

export interface GeminiSettings {
  imageSize: '1K' | '2K' | '4K'
  aspectRatio: StudioDraft['aspectRatio']
  googleSearch: boolean
}

export interface DashscopeSettings {
  workspaceId: string
  size: '1K' | '2K' | '4K'
  imageCount: number
  watermark: boolean
  thinkingMode: boolean
}

export interface ProviderSettings {
  doubao: DoubaoSettings
  gemini: GeminiSettings
  dashscope: DashscopeSettings
  imageCount: number
  watermark: boolean
}

export interface PromptSection {
  id: string
  label: string
  content: string
}

export interface CompiledPrompt {
  positive: string
  negative: string
  sections: PromptSection[]
}

export interface ProviderConfig {
  id: string
  name: string
  type: ProviderType
  baseUrl: string
  model: string
  apiKey: string
  persistSecret: boolean
  enabled: boolean
  customHeaders: string
  customBodyTemplate: string
  settings: ProviderSettings
}

export interface GenerationJob {
  id: string
  createdAt: string
  word: string
  providerName: string
  prompt: string
  status: JobStatus
  imageUrl?: string
  imageUrls?: string[]
  message?: string
  usage?: string
}

export interface Preset {
  id: string
  name: string
  description: string
  draft: StudioDraft
}
