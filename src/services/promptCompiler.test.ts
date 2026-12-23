import { describe, expect, it } from 'vitest'
import { defaultDraft } from '../data/defaults'
import { compilePrompt, validateDraft } from './promptCompiler'

describe('compilePrompt', () => {
  it('把单词、原义、谐音和场景编译成可追溯提示词', () => {
    const result = compilePrompt(defaultDraft)

    expect(result.positive).toContain('clap')
    expect(result.positive).toContain('鼓掌；鼓掌欢迎')
    expect(result.positive).toContain('客来铺')
    expect(result.positive).toContain('店员面向客人开心鼓掌')
    expect(result.sections.map((section) => section.id)).toEqual(['goal', 'bridge', 'scene', 'style', 'composition', 'text'])
  })

  it('只有人物上镜时才写入人物参考规则', () => {
    const withoutPerson = compilePrompt(defaultDraft)
    const withPerson = compilePrompt({
      ...defaultDraft,
      personMode: 'upload',
      referenceImage: 'data:image/png;base64,test',
      portraitAuthorized: true,
      oversizedHead: true,
    })

    expect(withoutPerson.sections.some((section) => section.id === 'person')).toBe(false)
    expect(withPerson.positive).toContain('头大身子小')
    expect(withPerson.positive).toContain('不丑化')
  })
})

describe('validateDraft', () => {
  it('拦截缺少授权的人物生成', () => {
    const errors = validateDraft({
      ...defaultDraft,
      personMode: 'authorized-library',
      referenceImage: 'https://example.com/reference.jpg',
      portraitAuthorized: false,
    })

    expect(errors).toContain('人物上镜前必须确认已取得肖像与素材授权。')
  })

  it('完整的默认示例可以通过校验', () => {
    expect(validateDraft(defaultDraft)).toEqual([])
  })
})
