<script setup lang="ts">
import { computed, ref } from 'vue'
import { useStudioStore } from '../stores/studio'
import type { PersonMode, VisualStyle } from '../types'

const store = useStudioStore()
const copied = ref(false)
const promptMode = ref<'recipe' | 'raw'>('recipe')

const wordLetters = computed(() => store.draft.word.trim().toUpperCase().split(''))

const styleOptions: Array<{ id: VisualStyle; label: string; caption: string }> = [
  { id: 'photo', label: '真实场景', caption: '自然光 / 可信动作' },
  { id: 'comic', label: '漫画', caption: '明快 / 易读表情' },
  { id: 'clay', label: '黏土', caption: '亲切 / 定格质感' },
  { id: 'print', label: '教材版画', caption: '复古 / 有限色' },
]

const personOptions: Array<{ id: PersonMode; label: string }> = [
  { id: 'off', label: '不上镜' },
  { id: 'upload', label: '上传本人' },
  { id: 'authorized-library', label: '授权素材库' },
]

async function copyPrompt() {
  await navigator.clipboard.writeText(`${store.compiled.positive}\n\n负面提示：${store.compiled.negative}`)
  copied.value = true
  window.setTimeout(() => (copied.value = false), 1400)
}

function handleUpload(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) return store.notify('参考图请控制在 5MB 以内')
  const reader = new FileReader()
  reader.onload = () => {
    store.draft.referenceImage = String(reader.result)
    store.notify('参考图仅保存在当前浏览器工作区')
  }
  reader.readAsDataURL(file)
}

async function handleAdditionalUploads(event: Event) {
  const input = event.target as HTMLInputElement
  const files = [...(input.files ?? [])]
  const remaining = 9 - store.draft.additionalReferenceImages.length
  if (files.length > remaining) store.notify(`为兼容所有 Seedream 系列，当前最多再选 ${remaining} 张`)
  const selected = files.slice(0, Math.max(0, remaining)).filter((file) => file.size <= 5 * 1024 * 1024)
  const encoded = await Promise.all(selected.map((file) => new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })))
  store.draft.additionalReferenceImages.push(...encoded)
  input.value = ''
  if (encoded.length) store.notify(`已添加 ${encoded.length} 张辅助参考图`)
}

</script>

<template>
  <div class="workspace studio-page">
    <header class="page-header studio-header">
      <div>
        <div class="eyebrow"><span>WORKSPACE 01</span><i></i><span>视觉记忆编译器</span></div>
        <h1>让一个单词，<em>演成一幕。</em></h1>
        <p>把原义、谐音和画面调度成可追溯的模型提示词。</p>
      </div>
      <div class="header-actions">
        <button class="button ghost" type="button" @click="store.resetDraft">恢复示例</button>
        <button class="button ink" type="button" @click="store.savePreset">保存方案</button>
      </div>
    </header>

    <div class="studio-grid">
      <section class="editor-column" aria-label="生图配置">
        <div class="section-rule"><span>01</span><h2>单词种子</h2><small>WORD SEED</small></div>
        <div class="seed-panel">
          <label class="field hero-field">
            <span>英文单词</span>
            <input v-model="store.draft.word" maxlength="30" autocomplete="off" spellcheck="false" />
          </label>
          <div class="letter-track" aria-hidden="true">
            <b v-for="(letter, index) in wordLetters" :key="`${letter}-${index}`">{{ letter }}</b>
          </div>
          <div class="form-grid two">
            <label class="field">
              <span>原始含义</span>
              <input v-model="store.draft.meaning" placeholder="例：鼓掌欢迎" />
            </label>
            <label class="field rhyme-field">
              <span>中文谐音</span>
              <input v-model="store.draft.homophone" placeholder="例：客来铺" />
            </label>
          </div>
          <label class="field">
            <span>记忆桥 <small>解释谐音怎样回到原义</small></span>
            <textarea v-model="store.draft.memoryBridge" rows="2"></textarea>
          </label>
        </div>

        <div class="section-rule"><span>02</span><h2>场景导演</h2><small>SCENE DIRECTION</small></div>
        <div class="plain-panel">
          <label class="field">
            <span>发生地点与环境</span>
            <textarea v-model="store.draft.setting" rows="2"></textarea>
          </label>
          <label class="field">
            <span>人物动作与瞬间</span>
            <textarea v-model="store.draft.action" rows="2"></textarea>
          </label>

          <fieldset class="choice-group">
            <legend>画面类型</legend>
            <div class="style-grid">
              <button
                v-for="option in styleOptions"
                :key="option.id"
                type="button"
                class="style-choice"
                :class="{ selected: store.draft.visualStyle === option.id }"
                @click="store.draft.visualStyle = option.id"
              >
                <span class="style-swatch" :data-style="option.id"></span>
                <strong>{{ option.label }}</strong>
                <small>{{ option.caption }}</small>
              </button>
            </div>
          </fieldset>

          <div class="range-grid">
            <label class="range-field">
              <span><b>搞怪程度</b><output>{{ store.draft.humorLevel }}</output></span>
              <input v-model.number="store.draft.humorLevel" type="range" min="0" max="100" />
              <small>克制</small><small>夸张</small>
            </label>
            <label class="range-field">
              <span><b>写实程度</b><output>{{ store.draft.realism }}</output></span>
              <input v-model.number="store.draft.realism" type="range" min="0" max="100" />
              <small>插画</small><small>摄影</small>
            </label>
          </div>
        </div>

        <div class="section-rule"><span>03</span><h2>人物与构图</h2><small>CAST & FRAME</small></div>
        <div class="plain-panel last-panel">
          <fieldset class="choice-group">
            <legend>人物上镜</legend>
            <div class="segmented">
              <button
                v-for="option in personOptions"
                :key="option.id"
                type="button"
                :class="{ selected: store.draft.personMode === option.id }"
                @click="store.draft.personMode = option.id"
              >{{ option.label }}</button>
            </div>
          </fieldset>

          <div v-if="store.draft.personMode !== 'off'" class="portrait-box">
            <div class="portrait-preview">
              <img v-if="store.draft.referenceImage" :src="store.draft.referenceImage" alt="人物参考图预览" />
              <span v-else>参考图<br />待选择</span>
            </div>
            <div>
              <template v-if="store.draft.personMode === 'upload'">
                <label class="button outline upload-button">选择本地照片<input type="file" accept="image/*" @change="handleUpload" /></label>
                <p>仅存于当前浏览器；建议使用清晰正脸或半身照。</p>
              </template>
              <template v-else>
                <strong>选择已授权的素材</strong>
                <label class="button outline upload-button">选择本地素材<input type="file" accept="image/*" @change="handleUpload" /></label>
                <p>请自行核对素材与肖像授权范围。</p>
              </template>
            </div>
          </div>

          <div v-if="store.draft.personMode !== 'off' && store.draft.referenceImage" class="multi-reference-box">
            <div class="multi-reference-head">
              <span><strong>辅助参考图</strong><small>Seedream 可结合多张人物、服装或场景参考</small></span>
              <label class="text-button">添加图片<input type="file" accept="image/*" multiple @change="handleAdditionalUploads" /></label>
            </div>
            <div class="reference-strip">
              <div class="reference-thumb primary"><img :src="store.draft.referenceImage" alt="主参考图" /><span>主图</span></div>
              <div v-for="(image, index) in store.draft.additionalReferenceImages" :key="`${image.slice(0, 24)}-${index}`" class="reference-thumb">
                <img :src="image" :alt="`辅助参考图 ${index + 1}`" />
                <button type="button" :aria-label="`移除辅助参考图 ${index + 1}`" @click="store.draft.additionalReferenceImages.splice(index, 1)">×</button>
              </div>
            </div>
            <p>当前 {{ 1 + store.draft.additionalReferenceImages.length }} 张；主图用于人物身份，其余图片用于补充造型和环境。</p>
          </div>

          <label v-if="store.draft.personMode !== 'off'" class="authorization-check">
            <input v-model="store.draft.portraitAuthorized" type="checkbox" />
            <span><strong>我确认已取得肖像与素材授权</strong><small>未勾选时生成操作会被拦截。</small></span>
          </label>

          <div class="compact-options">
            <label class="toggle-row">
              <span><strong>头大身子小</strong><small>友善夸张，不丑化人物</small></span>
              <input v-model="store.draft.oversizedHead" type="checkbox" role="switch" :disabled="store.draft.personMode === 'off'" />
            </label>
            <label class="toggle-row">
              <span><strong>画面内显示单词</strong><small>模型文字可能出现拼写错误</small></span>
              <input v-model="store.draft.showText" type="checkbox" role="switch" />
            </label>
            <label class="field compact-field">
              <span>画幅比例</span>
              <select v-model="store.draft.aspectRatio">
                <option value="1:1">1:1 · 单词卡</option>
                <option value="4:3">4:3 · 教材配图</option>
                <option value="3:4">3:4 · 移动端</option>
                <option value="16:9">16:9 · 课程视频</option>
              </select>
            </label>
          </div>
        </div>
      </section>

      <aside class="prompt-column" aria-label="提示词预览">
        <div class="prompt-sticky">
          <div class="prompt-topline">
            <div><span class="live-dot"></span> PROMPT RECIPE</div>
            <div class="mode-tabs">
              <button type="button" :class="{ active: promptMode === 'recipe' }" @click="promptMode = 'recipe'">配方</button>
              <button type="button" :class="{ active: promptMode === 'raw' }" @click="promptMode = 'raw'">原文</button>
            </div>
          </div>

          <div class="prompt-hero">
            <small>MNEMONIC SCENE</small>
            <strong>{{ store.draft.word || 'WORD' }}</strong>
            <span>→</span>
            <em>{{ store.draft.homophone || '中文谐音' }}</em>
          </div>

          <div v-if="promptMode === 'recipe'" class="recipe-list">
            <article v-for="(section, index) in store.compiled.sections" :key="section.id">
              <span>{{ String(index + 1).padStart(2, '0') }}</span>
              <div><small>{{ section.label }}</small><p>{{ section.content }}</p></div>
            </article>
          </div>
          <div v-else class="raw-prompt">{{ store.compiled.positive }}</div>

          <details class="negative-prompt">
            <summary>负面提示词 <span>{{ store.draft.negativePrompt.split('，').length }} 项</span></summary>
            <textarea v-model="store.draft.negativePrompt" rows="3"></textarea>
          </details>

          <div v-if="store.validationErrors.length" class="validation-box" role="alert">
            <strong>生成前还需处理</strong>
            <ul><li v-for="error in store.validationErrors" :key="error">{{ error }}</li></ul>
          </div>

          <div class="provider-strip">
            <label>
              <span>调用模型</span>
              <select v-model="store.activeProviderId">
                <option v-for="provider in store.providers" :key="provider.id" :value="provider.id">{{ provider.name }}</option>
              </select>
            </label>
            <button class="text-button" type="button" @click="store.view = 'providers'">配置 →</button>
          </div>

          <div class="generate-actions">
            <button class="button outline" type="button" @click="store.dryRun">Dry Run</button>
            <button class="button copy" type="button" @click="copyPrompt">{{ copied ? '已复制' : '复制提示词' }}</button>
            <button class="button generate" type="button" :disabled="store.isGenerating" @click="store.generate">
              <span>{{ store.isGenerating ? '生成中…' : '开始生成' }}</span><b>↗</b>
            </button>
          </div>
          <p class="send-notice">点击「开始生成」才会把提示词与授权参考图发送到所选 API。</p>
        </div>
      </aside>
    </div>
  </div>
</template>
