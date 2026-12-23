<script setup lang="ts">
import { computed } from 'vue'
import { vendorPresets } from '../data/providerPresets'
import { useStudioStore } from '../stores/studio'
import type { DoubaoModelSeries } from '../types'

const store = useStudioStore()
const current = computed(() => store.activeProvider)
const currentPreset = computed(() => vendorPresets.find((item) => item.id === current.value?.type))

const seriesMeta: Record<DoubaoModelSeries, { label: string; note: string; resolutions: string[] }> = {
  'seedream-5-pro': { label: 'Seedream 5.0 Pro', note: '单图质量优先 · 最多 10 张参考图', resolutions: ['1K', '1.5K', '2K'] },
  'seedream-5-lite': { label: 'Seedream 5.0 Lite', note: '组图 / 流式 / 联网搜索', resolutions: ['2K', '3K', '4K'] },
  'seedream-4.5': { label: 'Seedream 4.5', note: '组图与流式 · 2K / 4K', resolutions: ['2K', '4K'] },
  'seedream-4.0': { label: 'Seedream 4.0', note: '组图与流式 · 1K / 2K / 4K', resolutions: ['1K', '2K', '4K'] },
}

const doubaoSeries = computed(() => current.value?.settings.doubao.modelSeries ?? 'seedream-5-pro')
const isDoubaoPro = computed(() => doubaoSeries.value === 'seedream-5-pro')
const isDoubaoLite = computed(() => doubaoSeries.value === 'seedream-5-lite')
const supportsDoubaoOutputFormat = computed(() => ['seedream-5-pro', 'seedream-5-lite'].includes(doubaoSeries.value))
const supportsDoubaoFast = computed(() => !['seedream-5-lite', 'seedream-4.5'].includes(doubaoSeries.value))

function maskKey(value: string) {
  if (!value) return '尚未输入'
  return `${value.slice(0, 3)}••••••${value.slice(-3)}`
}

function switchVendor(type: typeof vendorPresets[number]['id']) {
  if (current.value?.type === type) return
  store.switchProviderPreset(type)
}

function normalizeDoubaoSeries() {
  if (!current.value) return
  const settings = current.value.settings.doubao
  const allowed = seriesMeta[settings.modelSeries].resolutions
  if (!allowed.includes(settings.resolution)) settings.resolution = allowed[0] as typeof settings.resolution
  if (settings.modelSeries === 'seedream-5-pro') {
    settings.sequentialImageGeneration = 'disabled'
    settings.stream = false
    settings.webSearch = false
  }
  if (!supportsDoubaoFast.value) settings.optimizePromptMode = 'standard'
}
</script>

<template>
  <div class="workspace inner-page providers-page">
    <header class="page-header">
      <div>
        <div class="eyebrow"><span>WORKSPACE 03</span><i></i><span>供应商适配层</span></div>
        <h1>模型接入</h1>
        <p>豆包深度配置，多厂商一键切换；密钥、字段映射和能力差异保持可见。</p>
      </div>
      <button class="button ink" type="button" @click="store.addProvider('doubao-seedream')">新增接入</button>
    </header>

    <section class="vendor-switcher" aria-label="供应商方案">
      <button
        v-for="preset in vendorPresets"
        :key="preset.id"
        type="button"
        :class="{ active: current?.type === preset.id }"
        @click="switchVendor(preset.id)"
      >
        <span>{{ preset.shortName }}</span>
        <small>{{ preset.id === 'doubao-seedream' ? '深度支持' : '一键预设' }}</small>
      </button>
    </section>

    <div class="provider-layout">
      <aside class="provider-list">
        <button
          v-for="provider in store.providers"
          :key="provider.id"
          type="button"
          :class="{ active: store.activeProviderId === provider.id }"
          @click="store.activeProviderId = provider.id"
        >
          <span class="provider-status" :class="{ on: provider.enabled }"></span>
          <span><strong>{{ provider.name }}</strong><small>{{ provider.type }} · {{ provider.model || '待配置 Model ID' }}</small></span>
        </button>
      </aside>

      <section v-if="current" class="provider-editor">
        <div class="editor-title">
          <div><small>ACTIVE CONNECTOR / {{ currentPreset?.shortName }}</small><h2>{{ current.name }}</h2></div>
          <label class="toggle-row compact"><span>启用</span><input v-model="current.enabled" type="checkbox" role="switch" /></label>
        </div>

        <div class="vendor-intro">
          <div><strong>{{ currentPreset?.name }}</strong><p>{{ currentPreset?.description }}</p></div>
          <a v-if="currentPreset?.docsUrl" :href="currentPreset.docsUrl" target="_blank" rel="noreferrer">官方文档 ↗</a>
        </div>

        <div class="security-banner">
          <strong>浏览器直连仅适合个人试用</strong>
          <p>生产环境请把请求地址指向自有后端代理，由服务端密钥库注入 Key。每个厂商使用独立配置与独立 Key；一键切换只激活对应配置，不会跨厂商复用凭据。</p>
        </div>

        <div class="form-grid two">
          <label class="field"><span>配置名称</span><input v-model="current.name" /></label>
          <label class="field"><span>适配类型</span><select v-model="current.type" disabled><option :value="current.type">{{ current.type }}</option></select></label>
        </div>
        <label class="field"><span>POST 请求地址 <small>预设可继续修改，以适配企业代理</small></span><input v-model="current.baseUrl" /></label>
        <div class="form-grid two">
          <label class="field"><span>模型名称 / Model ID</span><input v-model="current.model" :placeholder="current.type === 'doubao-seedream' ? '从火山方舟控制台复制 Model ID 或 Endpoint ID' : '由供应商控制台确定'" /></label>
          <label class="field"><span>{{ currentPreset?.authLabel ?? 'API Key' }} <small>{{ maskKey(current.apiKey) }}</small></span><input v-model="current.apiKey" type="password" autocomplete="new-password" placeholder="仅当前会话可用" /></label>
        </div>

        <section v-if="current.type === 'doubao-seedream'" class="advanced-panel doubao-panel">
          <div class="advanced-title"><div><small>DOUBAO / DEEP CONTROL</small><h3>Seedream 深度参数</h3></div><span>依据所选系列动态校验</span></div>

          <div class="series-grid">
            <label v-for="(meta, id) in seriesMeta" :key="id" :class="{ selected: current.settings.doubao.modelSeries === id }">
              <input v-model="current.settings.doubao.modelSeries" type="radio" :value="id" @change="normalizeDoubaoSeries" />
              <strong>{{ meta.label }}</strong><small>{{ meta.note }}</small>
            </label>
          </div>

          <div class="capability-strip">
            <span class="on">文生图</span><span class="on">单/多图参考</span>
            <span :class="{ on: !isDoubaoPro }">组图</span><span :class="{ on: !isDoubaoPro }">流式</span>
            <span :class="{ on: isDoubaoLite }">联网搜索</span><span :class="{ on: supportsDoubaoOutputFormat }">PNG/JPEG</span>
          </div>

          <div class="form-grid two settings-block">
            <fieldset class="choice-group">
              <legend>尺寸方式</legend>
              <div class="segmented">
                <button type="button" :class="{ selected: current.settings.doubao.sizeMode === 'preset' }" @click="current.settings.doubao.sizeMode = 'preset'">分辨率档位</button>
                <button type="button" :class="{ selected: current.settings.doubao.sizeMode === 'custom' }" @click="current.settings.doubao.sizeMode = 'custom'">自定义像素</button>
              </div>
            </fieldset>
            <label v-if="current.settings.doubao.sizeMode === 'preset'" class="field"><span>输出分辨率</span><select v-model="current.settings.doubao.resolution"><option v-for="item in seriesMeta[doubaoSeries].resolutions" :key="item" :value="item">{{ item }}</option></select></label>
            <label v-else class="field"><span>宽x高 <small>例：2048x1024</small></span><input v-model="current.settings.doubao.customSize" /></label>
          </div>

          <div class="settings-grid">
            <label class="field"><span>提示词优化</span><select v-model="current.settings.doubao.optimizePromptMode"><option value="standard">standard · 质量优先</option><option value="fast" :disabled="!supportsDoubaoFast">fast · 时延优先</option></select></label>
            <label class="field"><span>返回格式</span><select v-model="current.settings.doubao.responseFormat"><option value="url">URL · 24 小时有效</option><option value="b64_json">Base64 JSON</option></select></label>
            <label class="field"><span>图像格式</span><select v-model="current.settings.doubao.outputFormat" :disabled="!supportsDoubaoOutputFormat"><option value="jpeg">JPEG</option><option value="png">PNG</option></select></label>
          </div>

          <div v-if="!isDoubaoPro" class="group-image-box">
            <label class="toggle-row"><span><strong>组图模式</strong><small>由模型判断是否输出关联图片组</small></span><input v-model="current.settings.doubao.sequentialImageGeneration" type="checkbox" true-value="auto" false-value="disabled" role="switch" /></label>
            <label v-if="current.settings.doubao.sequentialImageGeneration === 'auto'" class="range-field"><span><b>最多生成图片</b><output>{{ current.settings.doubao.maxImages }}</output></span><input v-model.number="current.settings.doubao.maxImages" type="range" min="1" max="15" /><small>1</small><small>15</small></label>
          </div>

          <div class="feature-toggles">
            <label class="toggle-row"><span><strong>流式返回</strong><small>{{ isDoubaoPro ? '5.0 Pro 暂不支持' : '逐张接收组图结果' }}</small></span><input v-model="current.settings.doubao.stream" type="checkbox" role="switch" :disabled="isDoubaoPro" /></label>
            <label class="toggle-row"><span><strong>联网搜索</strong><small>{{ isDoubaoLite ? '模型按需搜索实时信息' : '仅 5.0 Lite 支持' }}</small></span><input v-model="current.settings.doubao.webSearch" type="checkbox" role="switch" :disabled="!isDoubaoLite" /></label>
            <label class="toggle-row"><span><strong>AI 生成水印</strong><small>右下角显示 AI 生成标识</small></span><input v-model="current.settings.doubao.watermark" type="checkbox" role="switch" /></label>
          </div>

          <div class="parameter-note">
            <strong>当前请求摘要</strong>
            <p>{{ seriesMeta[doubaoSeries].label }} · {{ current.settings.doubao.sizeMode === 'preset' ? current.settings.doubao.resolution : current.settings.doubao.customSize }} · {{ current.settings.doubao.sequentialImageGeneration === 'auto' ? `最多 ${current.settings.doubao.maxImages} 张组图` : '单图' }} · {{ current.settings.doubao.responseFormat }}</p>
          </div>
        </section>

        <section v-else-if="current.type === 'gemini'" class="advanced-panel">
          <div class="advanced-title"><div><small>GEMINI / NATIVE</small><h3>图像生成参数</h3></div></div>
          <div class="settings-grid">
            <label class="field"><span>输出分辨率</span><select v-model="current.settings.gemini.imageSize"><option value="1K">1K</option><option value="2K">2K</option><option value="4K">4K</option></select></label>
            <label class="field"><span>画幅比例</span><select v-model="current.settings.gemini.aspectRatio"><option value="1:1">1:1</option><option value="4:3">4:3</option><option value="3:4">3:4</option><option value="16:9">16:9</option></select></label>
            <label class="toggle-row"><span><strong>Google Search</strong><small>支持时效内容 grounding</small></span><input v-model="current.settings.gemini.googleSearch" type="checkbox" role="switch" /></label>
          </div>
        </section>

        <section v-else-if="current.type === 'dashscope-wan'" class="advanced-panel">
          <div class="advanced-title"><div><small>DASHSCOPE / ASYNC</small><h3>万相异步任务参数</h3></div></div>
          <label class="field"><span>Workspace ID <small>用于替换请求地址中的 {WorkspaceId}</small></span><input v-model="current.settings.dashscope.workspaceId" placeholder="llm-xxxx" /></label>
          <div class="settings-grid">
            <label class="field"><span>输出分辨率</span><select v-model="current.settings.dashscope.size"><option value="1K">1K</option><option value="2K">2K</option><option value="4K">4K</option></select></label>
            <label class="field"><span>生成数量</span><input v-model.number="current.settings.dashscope.imageCount" type="number" min="1" max="4" /></label>
            <label class="toggle-row"><span><strong>思考模式</strong><small>复杂构图质量优先</small></span><input v-model="current.settings.dashscope.thinkingMode" type="checkbox" role="switch" /></label>
          </div>
        </section>

        <section v-else class="advanced-panel compact-advanced">
          <div class="advanced-title"><div><small>COMPATIBLE / COMMON</small><h3>通用图像参数</h3></div></div>
          <div class="settings-grid">
            <label class="field"><span>生成数量</span><input v-model.number="current.settings.imageCount" type="number" min="1" max="8" /></label>
            <label class="toggle-row"><span><strong>请求水印</strong><small>是否生效由供应商决定</small></span><input v-model="current.settings.watermark" type="checkbox" role="switch" /></label>
          </div>
        </section>

        <label class="authorization-check key-persist">
          <input v-model="current.persistSecret" type="checkbox" />
          <span><strong>在此浏览器持久化密钥</strong><small>不推荐。开启后密钥会写入 localStorage，任何同源脚本都可能读取。</small></span>
        </label>

        <details class="raw-overrides">
          <summary>专家模式 · 原始 JSON 覆写</summary>
          <div class="form-grid two code-fields">
            <label class="field"><span>自定义请求头 JSON</span><textarea v-model="current.customHeaders" rows="7" spellcheck="false"></textarea></label>
            <label class="field"><span>请求体顶层覆写 JSON</span><textarea v-model="current.customBodyTemplate" rows="7" spellcheck="false"></textarea></label>
          </div>
          <p>同名字段会覆盖可视化配置生成的顶层请求字段；错误配置可能导致供应商拒绝请求。</p>
        </details>
      </section>
    </div>
  </div>
</template>
