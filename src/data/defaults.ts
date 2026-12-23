import type { Preset, ProviderConfig, StudioDraft } from '../types'
import { createProviderFromPreset } from './providerPresets'

export const defaultDraft: StudioDraft = {
  word: 'clap',
  meaning: '鼓掌；鼓掌欢迎',
  homophone: '客来铺',
  memoryBridge: '店铺里来了客人，店员立刻鼓掌欢迎。',
  setting: '一家明亮、真实的街边小店，货架与收银台细节清晰',
  action: '客人刚推门进店，店员面向客人开心鼓掌，所有人的动作自然',
  visualStyle: 'photo',
  humorLevel: 35,
  realism: 88,
  aspectRatio: '4:3',
  personMode: 'off',
  referenceImage: '',
  additionalReferenceImages: [],
  portraitAuthorized: false,
  oversizedHead: false,
  showText: false,
  negativePrompt: '多余手指，畸形手部，重复人物，模糊五官，水印，品牌标志，乱码文字，过度磨皮',
}

export const builtInPresets: Preset[] = [
  {
    id: 'clap-store',
    name: 'CLAP · 客来铺',
    description: '真实店铺欢迎场景，突出「鼓掌」动作与谐音桥。',
    draft: { ...defaultDraft },
  },
  {
    id: 'ambition-biscuit',
    name: 'AMBITION · 俺必胜',
    description: '把“雄心”联想到考场前自信说「俺必胜」。',
    draft: {
      ...defaultDraft,
      word: 'ambition',
      meaning: '雄心；抱负',
      homophone: '俺必胜',
      memoryBridge: '考生握拳走进考场，自信地说「俺必胜」，表现为实现抱负而努力。',
      setting: '清晨的大学教学楼走廊，考场入口在远处',
      action: '考生握拳给自己打气，步伐坚定，周围同学准备进场',
      visualStyle: 'comic',
      humorLevel: 45,
      realism: 45,
    },
  },
  {
    id: 'pest-pat',
    name: 'PEST · 拍死它',
    description: '用夸张但不血腥的动作记住「害虫」。',
    draft: {
      ...defaultDraft,
      word: 'pest',
      meaning: '害虫；讨厌的人或事物',
      homophone: '拍死它',
      memoryBridge: '厨房出现一只害虫，人物拿着苍蝇拍说「拍死它」。',
      setting: '整洁明亮的家庭厨房，台面上没有食物残渣',
      action: '人物举起苍蝇拍追赶一只卡通化小虫，动作夸张但不暴力血腥',
      visualStyle: 'comic',
      humorLevel: 80,
      realism: 35,
    },
  },
]

export const defaultProviders: ProviderConfig[] = [
  createProviderFromPreset('doubao-seedream', 'default-doubao'),
]

