import type { CompiledPrompt, DoubaoSettings, ProviderConfig, StudioDraft } from '../types'

export interface GenerationResult {
  imageUrl?: string
  imageUrls: string[]
  usage?: string
  raw: unknown
}

function parseJsonObject(input: string, field: string): Record<string, unknown> {
  try {
    const parsed: unknown = JSON.parse(input || '{}')
    if (!parsed || Array.isArray(parsed) || typeof parsed !== 'object') throw new Error()
    return parsed as Record<string, unknown>
  } catch {
    throw new Error(`${field} 必须是合法的 JSON 对象。`)
  }
}

function dataUrl(value: string, fallbackMime = 'image/png'): string {
  return value.startsWith('data:') ? value : `data:${fallbackMime};base64,${value}`
}

export function extractImageUrls(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object') return []
  const record = payload as Record<string, unknown>
  const urls: string[] = []

  if (typeof record.url === 'string') urls.push(record.url)
  if (typeof record.imageUrl === 'string') urls.push(record.imageUrl)
  if (typeof record.b64_json === 'string') {
    const format = record.output_format === 'jpeg' ? 'jpeg' : 'png'
    urls.push(dataUrl(record.b64_json, `image/${format}`))
  }

  if (Array.isArray(record.data)) {
    for (const item of record.data) urls.push(...extractImageUrls(item))
  }

  const output = record.output
  if (output && typeof output === 'object') {
    const outputRecord = output as Record<string, unknown>
    if (Array.isArray(outputRecord.results)) {
      for (const item of outputRecord.results) urls.push(...extractImageUrls(item))
    }
  }

  if (Array.isArray(record.candidates)) {
    for (const candidate of record.candidates) {
      if (!candidate || typeof candidate !== 'object') continue
      const content = (candidate as Record<string, unknown>).content
      if (!content || typeof content !== 'object') continue
      const parts = (content as Record<string, unknown>).parts
      if (!Array.isArray(parts)) continue
      for (const part of parts) {
        if (!part || typeof part !== 'object') continue
        const partRecord = part as Record<string, unknown>
        const inline = partRecord.inlineData ?? partRecord.inline_data
        if (!inline || typeof inline !== 'object') continue
        const inlineRecord = inline as Record<string, unknown>
        if (typeof inlineRecord.data === 'string') {
          urls.push(dataUrl(inlineRecord.data, typeof inlineRecord.mimeType === 'string' ? inlineRecord.mimeType : String(inlineRecord.mime_type ?? 'image/png')))
        }
      }
    }
  }

  return [...new Set(urls)]
}

function getErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== 'object') return fallback
  const record = payload as Record<string, unknown>
  if (typeof record.message === 'string') return record.message
  if (record.error && typeof record.error === 'object') {
    const error = record.error as Record<string, unknown>
    if (typeof error.message === 'string') return error.message
    if (typeof error.code === 'string') return error.code
  }
  return fallback
}

function getReferenceImages(draft: StudioDraft): string[] {
  if (draft.personMode === 'off') return []
  return [draft.referenceImage, ...draft.additionalReferenceImages].filter(Boolean)
}

function ratioToPixels(ratio: StudioDraft['aspectRatio']): string {
  return { '1:1': '1024x1024', '4:3': '1152x864', '3:4': '864x1152', '16:9': '1424x800' }[ratio]
}

function validateDoubao(settings: DoubaoSettings, references: string[]) {
  const isPro = settings.modelSeries === 'seedream-5-pro'
  const referenceLimit = isPro ? 10 : 14
  if (references.length > referenceLimit) throw new Error(`当前 Seedream 系列最多支持 ${referenceLimit} 张参考图。`)
  if (!isPro && settings.sequentialImageGeneration === 'auto' && references.length + settings.maxImages > 15) {
    throw new Error('组图模式要求“参考图数量 + 最大生成数量”不超过 15。')
  }
  if (settings.sizeMode === 'custom' && !/^\d+x\d+$/.test(settings.customSize)) {
    throw new Error('豆包自定义尺寸必须使用“宽x高”格式，例如 2048x1024。')
  }
}

async function parseResponse(response: Response): Promise<unknown> {
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('text/event-stream')) {
    const text = await response.text()
    const events: unknown[] = []
    for (const line of text.split('\n')) {
      if (!line.startsWith('data:')) continue
      const value = line.slice(5).trim()
      if (!value || value === '[DONE]') continue
      try { events.push(JSON.parse(value) as unknown) } catch { /* 忽略非 JSON 心跳行 */ }
    }
    return { events, data: events.flatMap((event) => extractImageUrls(event).map((url) => ({ url }))) }
  }
  return response.json().catch(() => ({ message: response.statusText })) as Promise<unknown>
}

function mergeHeaders(provider: ProviderConfig, defaults: Record<string, string>): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    ...defaults,
    ...Object.fromEntries(
      Object.entries(parseJsonObject(provider.customHeaders, '自定义请求头')).map(([key, value]) => [key, String(value)]),
    ),
  }
}

async function sendJson(url: string, headers: Record<string, string>, body: Record<string, unknown>): Promise<{ raw: unknown; response: Response }> {
  const response = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) })
  const raw = await parseResponse(response)
  if (!response.ok) throw new Error(getErrorMessage(raw, `HTTP ${response.status}`))
  return { raw, response }
}

async function generateDoubao(provider: ProviderConfig, compiled: CompiledPrompt, draft: StudioDraft): Promise<GenerationResult> {
  const settings = provider.settings.doubao
  const references = getReferenceImages(draft)
  validateDoubao(settings, references)
  const isPro = settings.modelSeries === 'seedream-5-pro'
  const supportsOutputFormat = settings.modelSeries === 'seedream-5-pro' || settings.modelSeries === 'seedream-5-lite'
  const supportsWebSearch = settings.modelSeries === 'seedream-5-lite'
  const supportsStream = !isPro
  const prompt = compiled.negative ? `${compiled.positive}\n避免出现：${compiled.negative}` : compiled.positive

  const body: Record<string, unknown> = {
    model: provider.model.trim(),
    prompt,
    image: references.length === 0 ? undefined : references.length === 1 ? references[0] : references,
    size: settings.sizeMode === 'custom' ? settings.customSize : settings.resolution,
    optimize_prompt_options: { mode: settings.optimizePromptMode },
    response_format: settings.responseFormat,
    watermark: settings.watermark,
    stream: supportsStream ? settings.stream : false,
  }
  if (supportsOutputFormat) body.output_format = settings.outputFormat
  if (!isPro) {
    body.sequential_image_generation = settings.sequentialImageGeneration
    if (settings.sequentialImageGeneration === 'auto') body.sequential_image_generation_options = { max_images: settings.maxImages }
  }
  if (supportsWebSearch && settings.webSearch) body.tools = [{ type: 'web_search' }]

  const customBody = parseJsonObject(provider.customBodyTemplate, '自定义请求体')
  const headers = mergeHeaders(provider, { Authorization: `Bearer ${provider.apiKey.trim()}` })
  const { raw } = await sendJson(provider.baseUrl.trim(), headers, { ...body, ...customBody })
  const imageUrls = extractImageUrls(raw)
  const record = raw && typeof raw === 'object' ? raw as Record<string, unknown> : {}
  const usageRecord = record.usage && typeof record.usage === 'object' ? record.usage as Record<string, unknown> : {}
  const usage = typeof usageRecord.generated_images === 'number'
    ? `生成 ${usageRecord.generated_images} 张 · ${String(usageRecord.total_tokens ?? 0)} tokens`
    : undefined
  return { imageUrl: imageUrls[0], imageUrls, usage, raw }
}

function parseInlineImage(reference: string): { inline_data: { mime_type: string; data: string } } {
  const match = reference.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
  if (!match) throw new Error('Gemini 浏览器直连的参考图必须是本地上传的 Base64 图片。')
  return { inline_data: { mime_type: match[1], data: match[2] } }
}

async function generateGemini(provider: ProviderConfig, compiled: CompiledPrompt, draft: StudioDraft): Promise<GenerationResult> {
  const settings = provider.settings.gemini
  const references = getReferenceImages(draft)
  const parts: Array<Record<string, unknown>> = references.map(parseInlineImage)
  parts.push({ text: compiled.negative ? `${compiled.positive}\nAvoid: ${compiled.negative}` : compiled.positive })
  const body: Record<string, unknown> = {
    contents: [{ parts }],
    generationConfig: {
      responseModalities: ['Image'],
      responseFormat: { image: { aspectRatio: settings.aspectRatio, imageSize: settings.imageSize } },
    },
  }
  if (settings.googleSearch) body.tools = [{ googleSearch: {} }]
  const url = provider.baseUrl.replace('{model}', encodeURIComponent(provider.model.trim()))
  const headers = mergeHeaders(provider, { 'x-goog-api-key': provider.apiKey.trim() })
  const { raw } = await sendJson(url, headers, { ...body, ...parseJsonObject(provider.customBodyTemplate, '自定义请求体') })
  const imageUrls = extractImageUrls(raw)
  return { imageUrl: imageUrls[0], imageUrls, raw }
}

function getDashscopeTask(raw: unknown): string | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const output = (raw as Record<string, unknown>).output
  if (!output || typeof output !== 'object') return undefined
  const taskId = (output as Record<string, unknown>).task_id
  return typeof taskId === 'string' ? taskId : undefined
}

async function pollDashscope(provider: ProviderConfig, taskId: string, headers: Record<string, string>): Promise<unknown> {
  const queryUrl = provider.baseUrl.replace(/\/services\/.*$/, `/tasks/${taskId}`)
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (attempt) await new Promise((resolve) => window.setTimeout(resolve, 1500))
    const response = await fetch(queryUrl, { headers })
    const raw = await response.json().catch(() => ({ message: response.statusText })) as unknown
    if (!response.ok) throw new Error(getErrorMessage(raw, `HTTP ${response.status}`))
    const output = raw && typeof raw === 'object' ? (raw as Record<string, unknown>).output : undefined
    const status = output && typeof output === 'object' ? String((output as Record<string, unknown>).task_status ?? '') : ''
    if (status === 'SUCCEEDED') return raw
    if (status === 'FAILED' || status === 'CANCELED' || status === 'UNKNOWN') throw new Error(getErrorMessage(raw, `万相任务状态：${status}`))
  }
  throw new Error('万相任务等待超时，请稍后到供应商控制台查询。')
}

async function generateDashscope(provider: ProviderConfig, compiled: CompiledPrompt, draft: StudioDraft): Promise<GenerationResult> {
  const settings = provider.settings.dashscope
  if (!settings.workspaceId.trim()) throw new Error('请填写阿里云百炼 Workspace ID。')
  const url = provider.baseUrl.replace('{WorkspaceId}', settings.workspaceId.trim())
  const references = getReferenceImages(draft)
  const content: Array<Record<string, string>> = references.map((image) => ({ image }))
  content.push({ text: compiled.negative ? `${compiled.positive}\n避免：${compiled.negative}` : compiled.positive })
  const body = {
    model: provider.model.trim(),
    input: { messages: [{ role: 'user', content }] },
    parameters: {
      size: settings.size,
      n: settings.imageCount,
      watermark: settings.watermark,
      thinking_mode: settings.thinkingMode,
    },
    ...parseJsonObject(provider.customBodyTemplate, '自定义请求体'),
  }
  const headers = mergeHeaders(provider, {
    Authorization: `Bearer ${provider.apiKey.trim()}`,
    'X-DashScope-Async': 'enable',
  })
  const { raw: submitted } = await sendJson(url, headers, body)
  const taskId = getDashscopeTask(submitted)
  if (!taskId) throw new Error('万相任务已提交，但响应中没有 task_id。')
  const raw = await pollDashscope({ ...provider, baseUrl: url }, taskId, headers)
  const imageUrls = extractImageUrls(raw)
  return { imageUrl: imageUrls[0], imageUrls, raw }
}

async function generateCompatible(provider: ProviderConfig, compiled: CompiledPrompt, draft: StudioDraft): Promise<GenerationResult> {
  const references = getReferenceImages(draft)
  const body = {
    model: provider.model.trim(),
    prompt: compiled.positive,
    negative_prompt: compiled.negative,
    size: ratioToPixels(draft.aspectRatio),
    n: provider.settings.imageCount,
    image: references.length <= 1 ? references[0] : references,
    watermark: provider.settings.watermark,
    ...parseJsonObject(provider.customBodyTemplate, '自定义请求体'),
  }
  const headers = mergeHeaders(provider, { Authorization: `Bearer ${provider.apiKey.trim()}` })
  const { raw } = await sendJson(provider.baseUrl.trim(), headers, body)
  const imageUrls = extractImageUrls(raw)
  return { imageUrl: imageUrls[0], imageUrls, raw }
}

export async function generateImage(
  provider: ProviderConfig,
  compiled: CompiledPrompt,
  draft: StudioDraft,
): Promise<GenerationResult> {
  if (!provider.baseUrl.trim()) throw new Error('请先配置模型 API 地址。')
  if (!provider.model.trim()) throw new Error('请先配置模型名称或 Model ID。')
  if (!provider.apiKey.trim()) throw new Error('请先输入 API Key。')

  switch (provider.type) {
    case 'doubao-seedream': return generateDoubao(provider, compiled, draft)
    case 'gemini': return generateGemini(provider, compiled, draft)
    case 'dashscope-wan': return generateDashscope(provider, compiled, draft)
    default: return generateCompatible(provider, compiled, draft)
  }
}
