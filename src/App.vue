<script setup lang="ts">
import AppSidebar from './components/AppSidebar.vue'
import StudioView from './components/StudioView.vue'
import PresetsView from './components/PresetsView.vue'
import ProvidersView from './components/ProvidersView.vue'
import HistoryView from './components/HistoryView.vue'
import ComplianceView from './components/ComplianceView.vue'
import { useStudioStore } from './stores/studio'

const store = useStudioStore()
</script>

<template>
  <div class="app-shell">
    <AppSidebar />
    <main class="app-main">
      <StudioView v-if="store.view === 'studio'" />
      <PresetsView v-else-if="store.view === 'presets'" />
      <ProvidersView v-else-if="store.view === 'providers'" />
      <HistoryView v-else-if="store.view === 'history'" />
      <ComplianceView v-else />
    </main>
    <Transition name="toast">
      <div v-if="store.toast" class="toast" role="status" aria-live="polite">{{ store.toast }}</div>
    </Transition>
  </div>
</template>
