<script setup lang="ts">
import { ref } from 'vue'
import { Capacitor } from '@capacitor/core'
import { AppLauncher } from '@capacitor/app-launcher'
import { ExternalLink } from '@lucide/vue'

const android = 'https://sj.qq.com/appdetail/com.changan.scrm'
const ios = 'https://apps.apple.com/cn/app/id1187142142'
const platform = Capacitor.getPlatform()
const opening = ref(false)
const failed = ref(false)

async function openApp() {
  if (opening.value) return
  opening.value = true
  failed.value = false
  try {
    if (platform === 'android' && (await AppLauncher.openUrl({url:'com.changan.scrm'})).completed) return
    const store = await AppLauncher.openUrl({url:platform === 'ios' ? ios : android})
    failed.value = !store.completed
  } catch { failed.value = true }
  finally { opening.value = false }
}
</script>

<template>
  <div class="stack gap8">
    <button v-if="platform !== 'web'" type="button" class="primary" :disabled="opening" @click="openApp">
      {{ platform === 'android' ? '打开长安汽车 App' : '在 App Store 查看长安汽车' }}<ExternalLink :size="16" />
    </button>
    <div v-else class="grid2 gap8">
      <a class="pill row gap4 label-md" :href="android" target="_blank" rel="noopener noreferrer">安卓应用宝 <ExternalLink :size="14" /></a>
      <a class="pill row gap4 label-md" :href="ios" target="_blank" rel="noopener noreferrer">App Store <ExternalLink :size="14" /></a>
    </div>
    <span v-if="failed" class="body-sm amber" role="alert">未能打开应用，请在手机应用商店搜索「长安汽车」。</span>
    <span v-else-if="platform === 'android'" class="body-sm muted">未安装时将打开应用宝下载页。</span>
  </div>
</template>

<style scoped>
a { min-height: 44px; justify-content: center; }
</style>
