import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultDraft } from '../data/defaults'
import { createDefaultProviderSettings } from '../data/providerPresets'
import { compilePrompt } from './promptCompiler'
import { generateImage } from './generation'
import type { ProviderConfig } from '../types'

const provider: ProviderConfig = {
  id: 'test',
  name: 'Test gateway',
  type: 'openai-compatible',
  baseUrl: 'https://gateway.example/v1/images/generations',
  model: 'image-model',
  apiKey: 'secret-test-key',
  persistSecret: false,
  enabled: true,
  customHeaders: '{"X-Workspace":"yanscene"}',
  customBodyTemplate: '{"quality":"high"}',
  settings: createDefaultProviderSettings(),
}

afterEach(() => vi.unstubAllGlobals())

describe('generateImage', () => {
  it('构造统一请求并解析常见图片 URL 响应', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ data: [{ url: 'https://cdn.example/result.png' }] }),
    })
    vi.stubGlobal('fetch', fetchMock)

    const result = await generateImage(provider, compilePrompt(defaultDraft), defaultDraft)

    expect(result.imageUrl).toBe('https://cdn.example/result.png')
    const [, init] = fetchMock.mock.calls[0]
    expect(init.headers.Authorization).toBe('Bearer secret-test-key')
    expect(init.headers['X-Workspace']).toBe('yanscene')
    expect(JSON.parse(init.body)).toMatchObject({ model: 'image-model', quality: 'high', size: '1152x864' })
  })

  it('缺少配置时不发送请求', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    await expect(generateImage({ ...provider, apiKey: '' }, compilePrompt(defaultDraft), defaultDraft)).rejects.toThrow('API Key')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('按 Seedream 文档映射豆包深度参数', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      json: () => Promise.resolve({ data: [{ b64_json: 'aGVsbG8=' }], usage: { generated_images: 1, total_tokens: 42 } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const doubao = {
      ...provider,
      type: 'doubao-seedream' as const,
      baseUrl: 'https://ark.cn-beijing.volces.com/api/v3/images/generations',
      settings: createDefaultProviderSettings(),
    }
    doubao.settings.doubao.modelSeries = 'seedream-5-lite'
    doubao.settings.doubao.resolution = '4K'
    doubao.settings.doubao.sequentialImageGeneration = 'auto'
    doubao.settings.doubao.maxImages = 3
    doubao.settings.doubao.webSearch = true

    const result = await generateImage(doubao, compilePrompt(defaultDraft), defaultDraft)

    const [, init] = fetchMock.mock.calls[0]
    expect(JSON.parse(init.body)).toMatchObject({
      size: '4K',
      optimize_prompt_options: { mode: 'standard' },
      sequential_image_generation: 'auto',
      sequential_image_generation_options: { max_images: 3 },
      tools: [{ type: 'web_search' }],
      watermark: true,
    })
    expect(result.imageUrls[0]).toBe('data:image/png;base64,aGVsbG8=')
    expect(result.usage).toContain('42 tokens')
  })
})
