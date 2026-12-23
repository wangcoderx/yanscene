<script setup lang="ts">
import { useStudioStore } from '../stores/studio'

const store = useStudioStore()
const statusLabels = {
  queued: '排队中',
  running: '生成中',
  succeeded: '已完成',
  failed: '失败',
  'dry-run': '仅校验',
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(value))
}
</script>

<template>
  <div class="workspace inner-page">
    <header class="page-header">
      <div>
        <div class="eyebrow"><span>WORKSPACE 04</span><i></i><span>可审计生成队列</span></div>
        <h1>生成记录</h1>
        <p>每个任务保留单词、模型、提示词快照和结果；API Key 从不进入记录。</p>
      </div>
      <button class="button outline" type="button" @click="store.view = 'studio'">返回创作台</button>
    </header>

    <div v-if="!store.jobs.length" class="empty-state">
      <span>NO JOBS / YET</span>
      <h2>先跑一次 Dry Run</h2>
      <p>不用配置模型，也能验证输入与提示词编译流程。</p>
      <button class="button ink" type="button" @click="store.view = 'studio'">去创作</button>
    </div>

    <section v-else class="jobs-list">
      <article v-for="job in store.jobs" :key="job.id" class="job-card">
        <div class="job-visual" :class="[`status-${job.status}`, { multi: (job.imageUrls?.length ?? 0) > 1 }]">
          <template v-if="job.imageUrls?.length">
            <img v-for="(image, index) in job.imageUrls.slice(0, 4)" :key="image" :src="image" :alt="`${job.word} 生成结果 ${index + 1}`" />
          </template>
          <img v-else-if="job.imageUrl" :src="job.imageUrl" :alt="`${job.word} 生成结果`" />
          <strong v-else>{{ job.word.slice(0, 2).toUpperCase() }}</strong>
        </div>
        <div class="job-main">
          <div class="job-title"><h2>{{ job.word }}</h2><span :class="`status-${job.status}`">{{ statusLabels[job.status] }}</span></div>
          <p>{{ job.message }} <span v-if="job.usage">{{ job.usage }}</span></p>
          <details><summary>查看提示词快照</summary><pre>{{ job.prompt }}</pre></details>
        </div>
        <div class="job-meta"><strong>{{ job.providerName }}</strong><span>{{ formatDate(job.createdAt) }}</span><small>{{ job.id.slice(0, 8) }}</small></div>
      </article>
    </section>
  </div>
</template>
