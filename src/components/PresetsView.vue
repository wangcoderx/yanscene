<script setup lang="ts">
import { useStudioStore } from '../stores/studio'

const store = useStudioStore()
</script>

<template>
  <div class="workspace inner-page">
    <header class="page-header">
      <div>
        <div class="eyebrow"><span>WORKSPACE 02</span><i></i><span>可复用记忆配方</span></div>
        <h1>方案库</h1>
        <p>把验证过的谐音桥、场景调度与风格参数复用到下一批单词。</p>
      </div>
      <button class="button ink" type="button" @click="store.exportWorkspace">导出工作区 JSON</button>
    </header>

    <section class="library-grid">
      <article v-for="(preset, index) in store.allPresets" :key="preset.id" class="preset-card">
        <div class="preset-number">{{ String(index + 1).padStart(2, '0') }}</div>
        <div class="preset-word">{{ preset.draft.word }}</div>
        <div class="preset-rhyme">{{ preset.draft.homophone }}</div>
        <p>{{ preset.description }}</p>
        <div class="preset-meta"><span>{{ preset.draft.visualStyle }}</span><span>{{ preset.draft.aspectRatio }}</span><span>搞怪 {{ preset.draft.humorLevel }}</span></div>
        <button class="button outline full" type="button" @click="store.applyPreset(preset)">载入创作台</button>
      </article>
    </section>
  </div>
</template>
