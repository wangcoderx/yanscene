import { computed, ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { builtInPresets, defaultDraft, defaultProviders } from '../data/defaults'
import { createProviderFromPreset, normalizeProvider } from '../data/providerPresets'
import { compilePrompt, validateDraft } from '../services/promptCompiler'
import { generateImage } from '../services/generation'
import type { GenerationJob, Preset, ProviderConfig, ProviderType, StudioDraft, ViewName } from '../types'

const STORAGE_KEY = 'yanscene-workspace-v1'

interface PersistedWorkspace {
  draft: StudioDraft
  providers: ProviderConfig[]
  customPresets: Preset[]
  jobs: GenerationJob[]
}

function sanitizeProviders(providers: ProviderConfig[]): ProviderConfig[] {
  return providers.map((provider) => ({
    ...provider,
    apiKey: provider.persistSecret ? provider.apiKey : '',
  }))
}

function loadWorkspace(): PersistedWorkspace | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as PersistedWorkspace) : null
  } catch {
    return null
  }
}

export const useStudioStore = defineStore('studio', () => {
  const saved = loadWorkspace()
  const view = ref<ViewName>('studio')
  const draft = ref<StudioDraft>({ ...defaultDraft, ...(saved?.draft ?? {}) })
  const providers = ref<ProviderConfig[]>((saved?.providers ?? structuredClone(defaultProviders)).map(normalizeProvider))
  const customPresets = ref<Preset[]>(saved?.customPresets ?? [])
  const jobs = ref<GenerationJob[]>(saved?.jobs ?? [])
  const activeProviderId = ref(providers.value[0]?.id ?? '')
  const isGenerating = ref(false)
  const toast = ref('')

  async function loadRuntimeProviderFile() {
    if (saved?.providers?.length) return
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}config/providers.json`, { cache: 'no-store' })
      if (!response.ok) return
      const payload = (await response.json()) as { providers?: ProviderConfig[] }
      if (!Array.isArray(payload.providers) || !payload.providers.length) return
      providers.value = payload.providers.map((provider) => normalizeProvider({
        ...provider,
        apiKey: provider.apiKey ?? '',
        persistSecret: provider.persistSecret ?? false,
      }))
      activeProviderId.value = providers.value[0]?.id ?? ''
      notify(`已从配置文件载入 ${providers.value.length} 个模型接入`)
    } catch {
      // 可选配置不存在或格式错误时沿用界面默认值，不阻断应用启动。
    }
  }

  const compiled = computed(() => compilePrompt(draft.value))
  const validationErrors = computed(() => validateDraft(draft.value))
  const allPresets = computed(() => [...builtInPresets, ...customPresets.value])
  const activeProvider = computed(() => providers.value.find((item) => item.id === activeProviderId.value) ?? providers.value[0])

  function persist() {
    const workspace: PersistedWorkspace = {
      draft: draft.value,
      providers: sanitizeProviders(providers.value),
      customPresets: customPresets.value,
      jobs: jobs.value.slice(0, 50),
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(workspace))
  }

  watch([draft, providers, customPresets, jobs], persist, { deep: true })

  function notify(message: string) {
    toast.value = message
    window.setTimeout(() => {
      if (toast.value === message) toast.value = ''
    }, 2400)
  }

  function applyPreset(preset: Preset) {
    draft.value = structuredClone(preset.draft)
    view.value = 'studio'
    notify(`已载入「${preset.name}」`)
  }

  function savePreset() {
    const suffix = new Date().toLocaleDateString('zh-CN')
    customPresets.value.unshift({
      id: crypto.randomUUID(),
      name: `${draft.value.word.toUpperCase()} · ${draft.value.homophone}`,
      description: `保存于 ${suffix}，${draft.value.visualStyle} 风格。`,
      draft: structuredClone(draft.value),
    })
    notify('方案已保存到本地浏览器')
  }

  function addProvider(type: ProviderType = 'doubao-seedream') {
    const provider = createProviderFromPreset(type)
    providers.value.push(provider)
    activeProviderId.value = provider.id
    notify(`已添加「${provider.name}」方案`)
  }

  function switchProviderPreset(type: ProviderType) {
    const existing = providers.value.find((item) => item.type === type)
    if (existing) {
      activeProviderId.value = existing.id
      notify(`已切换为「${existing.name}」配置`)
      return
    }
    addProvider(type)
  }

  function dryRun() {
    if (validationErrors.value.length) return notify(validationErrors.value[0])
    jobs.value.unshift({
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      word: draft.value.word,
      providerName: activeProvider.value?.name ?? '未配置模型',
      prompt: compiled.value.positive,
      status: 'dry-run',
      message: '提示词编译通过，未向外部模型发送数据。',
    })
    notify('Dry Run 已通过')
  }

  async function generate() {
    if (validationErrors.value.length) return notify(validationErrors.value[0])
    if (!activeProvider.value) return notify('请先添加模型配置')
    const job: GenerationJob = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      word: draft.value.word,
      providerName: activeProvider.value.name,
      prompt: compiled.value.positive,
      status: 'running',
    }
    jobs.value.unshift(job)
    isGenerating.value = true
    try {
      const result = await generateImage(activeProvider.value, compiled.value, draft.value)
      job.status = 'succeeded'
      job.imageUrl = result.imageUrl
      job.imageUrls = result.imageUrls
      job.usage = result.usage
      job.message = result.imageUrls.length
        ? `生成完成，共 ${result.imageUrls.length} 张。`
        : '请求成功，但响应中未识别到图片 URL。请检查自定义适配字段。'
      view.value = 'history'
    } catch (error) {
      job.status = 'failed'
      job.message = error instanceof Error ? error.message : '生成失败'
      notify(job.message)
    } finally {
      isGenerating.value = false
    }
  }

  function resetDraft() {
    draft.value = structuredClone(defaultDraft)
    notify('已恢复 CLAP 示例')
  }

  function exportWorkspace() {
    const payload = {
      exportedAt: new Date().toISOString(),
      draft: draft.value,
      providers: sanitizeProviders(providers.value).map((provider) => ({ ...provider, apiKey: '' })),
      customPresets: customPresets.value,
      jobs: jobs.value,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `yanscene-${draft.value.word || 'workspace'}.json`
    link.click()
    URL.revokeObjectURL(link.href)
  }

  void loadRuntimeProviderFile()

  return {
    view,
    draft,
    providers,
    customPresets,
    jobs,
    activeProviderId,
    activeProvider,
    compiled,
    validationErrors,
    allPresets,
    isGenerating,
    toast,
    applyPreset,
    savePreset,
    addProvider,
    switchProviderPreset,
    dryRun,
    generate,
    resetDraft,
    exportWorkspace,
    notify,
  }
})
