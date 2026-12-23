import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useStudioStore } from './studio'

describe('供应商一键切换', () => {
  beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
  })

  it('为新厂商创建独立配置，并在再次切换时保留各自密钥', () => {
    const store = useStudioStore()
    const doubao = store.activeProvider
    expect(doubao?.type).toBe('doubao-seedream')
    if (!doubao) throw new Error('缺少默认豆包配置')
    doubao.apiKey = 'doubao-local-key'

    store.switchProviderPreset('gemini')
    expect(store.activeProvider?.type).toBe('gemini')
    expect(store.activeProvider?.apiKey).toBe('')
    expect(store.providers).toHaveLength(2)

    store.switchProviderPreset('doubao-seedream')
    expect(store.activeProvider?.id).toBe(doubao.id)
    expect(store.activeProvider?.apiKey).toBe('doubao-local-key')
    expect(store.providers).toHaveLength(2)
  })
})
