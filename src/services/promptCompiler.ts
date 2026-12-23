import type { CompiledPrompt, StudioDraft, VisualStyle } from '../types'

const styleLabels: Record<VisualStyle, string> = {
  photo: '真实生活摄影，纪实质感，自然光，人物与环境比例可信',
  comic: '现代教育漫画，轮廓清楚，表情生动，色彩明快，画面易读',
  clay: '精致黏土定格动画质感，柔和棚拍光，材质细腻，造型亲切',
  print: '复古教材印刷插画，有限色版画质感，构图明确，纸张纹理克制',
}

const ratioDescriptions: Record<StudioDraft['aspectRatio'], string> = {
  '1:1': '正方形构图，主体居中，适合单词卡',
  '4:3': '横向 4:3 构图，主体与环境信息均衡',
  '3:4': '竖向 3:4 构图，适合移动端学习卡',
  '16:9': '电影感 16:9 横向构图，保留环境叙事空间',
}

export function compilePrompt(draft: StudioDraft): CompiledPrompt {
  const sections = [
    { id: 'goal', label: '学习目标', content: `为英语单词「${draft.word.trim()}」制作一张强记忆点的视觉联想图。原义是「${draft.meaning.trim()}」，中文谐音是「${draft.homophone.trim()}」。` },
    { id: 'bridge', label: '谐音桥', content: draft.memoryBridge.trim() },
    { id: 'scene', label: '场景', content: `${draft.setting.trim()}。${draft.action.trim()}。` },
    { id: 'style', label: '视觉风格', content: `${styleLabels[draft.visualStyle]}。写实程度 ${draft.realism}/100，搞怪程度 ${draft.humorLevel}/100。` },
    { id: 'composition', label: '构图', content: `${ratioDescriptions[draft.aspectRatio]}。清晰表现“${draft.meaning.trim()}”的动作含义，让谐音联想一眼可懂。` },
  ]

  if (draft.personMode !== 'off') {
    sections.push({
      id: 'person',
      label: '人物参考',
      content: draft.oversizedHead
        ? '使用已授权人物参考图，保留可识别的发型与眼镜特征；采用头大身子小的友善夸张比例，喜悦而不丑化。'
        : '使用已授权人物参考图，保留可识别的发型、眼镜与亲切神态，不改变身份特征，不制造贬损表达。',
    })
  }

  sections.push({
    id: 'text',
    label: '文字策略',
    content: draft.showText
      ? `画面中只出现英文单词“${draft.word.trim()}”，拼写准确、清晰可读，不出现其他文字。`
      : '画面中不要出现任何文字、字幕、招牌字样或水印。',
  })

  return {
    positive: sections.map((section) => section.content).filter(Boolean).join('\n'),
    negative: draft.negativePrompt.trim(),
    sections,
  }
}

export function validateDraft(draft: StudioDraft): string[] {
  const errors: string[] = []
  if (!draft.word.trim()) errors.push('请输入英文单词。')
  if (!draft.meaning.trim()) errors.push('请输入单词原义。')
  if (!draft.homophone.trim()) errors.push('请输入中文谐音。')
  if (!draft.memoryBridge.trim()) errors.push('请写出谐音与原义之间的记忆桥。')
  if (draft.personMode !== 'off' && !draft.referenceImage.trim()) errors.push('人物上镜时必须提供参考图。')
  if (draft.personMode !== 'off' && !draft.portraitAuthorized) errors.push('人物上镜前必须确认已取得肖像与素材授权。')
  return errors
}
