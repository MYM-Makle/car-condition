<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { ChevronRight, Gauge, Thermometer, Zap, Disc, ShieldCheck, Radar } from '@lucide/vue'

const systems = [
  ['动力系统','蓝鲸 1.4T ECU · 节气门 · 涡轮增压',Gauge,50,20],
  ['热管理系统','冷却液循环 · 空调压缩机 · 散热风扇',Thermometer,32,33],
  ['电器系统','BCM 车身域 · 12.6V 蓄电池 · 雷达传感',Zap,72,48],
  ['底盘系统','ESP 车身稳定 · EPB 电子驻车 · EPS 转向',Disc,28,66],
  ['车身安全','SRS 气囊阵列 · 安全带预紧 · TPMS 胎压',ShieldCheck,50,80],
] as const
const selected = ref(-1)
const step = ref(-1)
let timer:number
function scan() {
  step.value = selected.value = 0
  timer = window.setInterval(() => {
    step.value++
    selected.value = step.value % systems.length
    if (!selected.value) clearInterval(timer)
  },500)
}
onBeforeUnmount(() => clearInterval(timer))
</script>

<template>
  <main class="stack gap8">
    <section class="glass panel stack gap8">
      <div class="between label-sm" role="status"><span class="row gap4"><i class="dot ok" />{{ step<0?'3D 车模就绪 · 待扫描':step===5?'模拟完成 · 全车 0 故障码':'正在模拟 OBD-II 深度扫描…' }}</span><small class="mono-sm">{{ Math.max(step,0) }} / 5 模块</small></div>
      <div class="scene">
        <img src="/eado/panorama.jpg" alt="逸动 PLUS 俯视图" />
        <button v-for="([name,,,left,top],index) in systems" :key="name" class="point row gap4" :aria-pressed="selected===index" :style="{left:left+'%',top:top+'%'}" @click="selected=index">
          <i :class="{selected:index===selected,done:index<step}" /><span class="pill">{{ index===1?'热管理':name }}</span>
        </button>
        <div v-if="step>=0 && step<5" class="beam" />
      </div>
      <button class="primary" :disabled="step>=0 && step<5" @click="scan"><Radar :size="18" />{{ step<0?'开始全车故障扫描':step===5?'重新扫描全车':'正在扫描整车…' }}</button>
    </section>
    <div class="between"><h2>五大系统诊断明细</h2><RouterLink class="body-sm muted" to="/records/diagnosis">{{ step===5?'查看车检报告':'模拟扫描 · 不读取实车' }}<ChevronRight v-if="step===5" class="inline-arrow" :size="14" /></RouterLink></div>

    <button v-for="([name,desc,icon],index) in systems" :key="name" class="card row gap8" :class="index===selected?'active':'glass'" @click="selected=index">
      <component :is="icon" class="pill" :size="36" />
      <span class="stack"><b class="title">{{ name }}</b><small>{{ desc }}</small></span>
      <span class="label-sm" :class="{ok:index<step}">{{ step<0 ? '待扫描' : index<step ? '正常 · 0 故障' : step===index ? '检测中…' : '排队中' }}</span>
    </button>
  </main>
</template>

<style scoped>
.scene { height:340px; position:relative; overflow:hidden; border-radius:12px; background:#0d1014; }
.scene img { position:absolute; left:50%; top:50%; transform:translate(-50%,-50%) rotate(90deg); width:340px; max-width:none; height:210px; object-fit:cover; }
.point { position:absolute; transform:translate(-50%,-50%); white-space:nowrap; }
.point span { padding:3px 8px; font-size:11px; }
.point i { width:12px; height:12px; border:1px solid white; background:#ffffff88; border-radius:50%; }
.panel { margin-bottom:4px; }
.primary { height:44px; font-size:14px; border-radius:12px; }
.point .done { background: var(--ok); }
.point .selected:not(.done) { background: #fbbf24; box-shadow: 0 0 0 6px #fbbf2440; }
.beam { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(transparent,#10b98155); border-bottom: 2px solid var(--ok); animation: sweep 1.25s linear infinite alternate; }
@keyframes sweep { from { transform:translateY(-100%); } }
.card { text-align: left; border-radius: 12px; }
.card svg { padding: 8px; border-radius: 8px; flex:none; }
.card .stack { min-width: 0; flex: 1; }
.card small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
</style>
