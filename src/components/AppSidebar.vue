<script setup lang="ts">
import { useStudioStore } from '../stores/studio'
import type { ViewName } from '../types'

const store = useStudioStore()

const items: Array<{ id: ViewName; index: string; label: string; hint: string }> = [
  { id: 'studio', index: '01', label: '创作台', hint: '单词 → 场景' },
  { id: 'presets', index: '02', label: '方案库', hint: '复用记忆配方' },
  { id: 'providers', index: '03', label: '模型接入', hint: 'API 与密钥' },
  { id: 'history', index: '04', label: '生成记录', hint: '队列与结果' },
  { id: 'compliance', index: '05', label: '合规说明', hint: '肖像与安全' },
]
</script>

<template>
  <aside class="sidebar">
    <button class="brand" type="button" @click="store.view = 'studio'" aria-label="返回创作台">
      <span class="brand-mark" aria-hidden="true">谐</span>
      <span>
        <strong>谐影</strong>
        <small>YANSCENE / LAB</small>
      </span>
    </button>

    <nav class="nav-list" aria-label="主导航">
      <button
        v-for="item in items"
        :key="item.id"
        type="button"
        class="nav-item"
        :class="{ active: store.view === item.id }"
        :aria-current="store.view === item.id ? 'page' : undefined"
        @click="store.view = item.id"
      >
        <span class="nav-index">{{ item.index }}</span>
        <span class="nav-copy"><strong>{{ item.label }}</strong><small>{{ item.hint }}</small></span>
      </button>
    </nav>

    <div class="sidebar-footer">
      <span class="safety-dot" aria-hidden="true"></span>
      <p><strong>本地优先</strong><br />密钥默认不持久化</p>
    </div>
  </aside>
</template>
