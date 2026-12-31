<script setup lang="ts">
import { History } from '@lucide/vue'
import type { ControlLog } from './controlLog.ts'
defineProps<{ logs:ControlLog[]; preview:boolean; storageError:boolean }>()
</script>

<template>
  <main class="subpage stack gap12">
    <small>{{ preview ? '仅显示模拟操作' : '本设备 · 当前登录与车辆 · 最近 50 条，不含官方 App 的历史记录' }}</small>
    <small v-if="storageError" class="amber">本地存储不可用，刷新后记录可能丢失。</small>
    <div v-if="!logs.length" class="empty"><History :size="20" /> 暂无操作记录</div>
    <article v-for="(entry,index) in logs" :key="index" class="glass card stack gap12">
      <div class="between gap8">
        <h2>{{ entry.label }}</h2>
        <b class="body-md" :class="entry.state==='失败'?'danger':entry.state==='成功'?'ok':'amber'">{{ entry.state }}</b>
      </div>
      <small class="mono-sm">{{ entry.time }}</small>
      <div v-if="entry.reason" class="reason body-md">{{ entry.reason }}</div>
    </article>
  </main>
</template>

<style scoped>
.reason { background:var(--raised); border-radius:12px; padding:10px 12px; line-height:1.6; }
.reason::before { content:'•'; color:var(--amber); margin-right:8px; }
.danger,.amber,.ok { flex-shrink:0; }
</style>
