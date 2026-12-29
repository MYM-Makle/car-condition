<script setup lang="ts">
import { Snowflake, Sun, Wind, Thermometer, Minus, Plus, Armchair, CircleGauge, Wrench, ShieldCheck, ChevronRight } from '@lucide/vue'
import { computed, ref } from 'vue'
import type { Condition, Vehicle } from './changan.ts'
import { useReading } from './useReading.ts'
import type { ReadVehicle, Resource } from './readings.ts'

const props = defineProps<{ car: Partial<Condition>; vehicle: Vehicle; read: ReadVehicle; preview:boolean; simulate:(patch:Partial<Condition>)=>Promise<void> }>()
const climate = defineModel<{ target: number; seat: number; fragrance: boolean; preset: string }>({ required: true })
const emit = defineEmits<{ notice: [string]; log:[string]; records:[Resource] }>()
const preview = props.preview
const adjusting = ref(false)
const wheels = ['左前轮', '右前轮', '左后轮', '右后轮']
const maintenance = useReading(props.read,'maintenance')
void maintenance.load()
const presets = [
  { id: 'summer', label: '夏季极速', brief: '18°C 强冷', icon: Snowflake, color: 'accent', status: '夏季模式运行中', desc: '夏季极速降温 · 四窗留缝散气' },
  { id: 'winter', label: '冬季暖风', brief: '26°C 暖风', icon: Sun, color: 'amber', status: '冬季模式运行中', desc: '冬季暖风出行 · 前挡除霜' },
  { id: 'vent', label: '换气通风', brief: '天窗起翘', icon: Wind, color: '', status: '换气通风中', desc: '全景天窗起翘 · 四门车窗留缝' },
]
const mode = computed(() => presets.find(p => p.id === climate.value.preset))
const status = computed(() => {
  if (mode.value) return mode.value.status
  if (preview && props.car.ac) return `运行中 · 设定 ${climate.value.target}°C`
  const state = props.car.ac == null ? '--' : props.car.ac ? '运行中' : '待机'
  return `${state} · 车内 ${props.car.temperature ?? '--'}°C`
})

async function adjust(setting: 'temp' | 'seat' | 'preset', value: number) {
  if (adjusting.value) return
  const options = { ...climate.value }
  let patch:Partial<Condition> | undefined, message:string
  if (setting === 'seat') {
    options.seat = value
    message = '主驾座椅加热 · ' + ['关', '1档低热', '2档高热'][value]
  } else if (setting === 'temp') {
    options.target = Math.min(32, Math.max(16, options.target + value))
    options.preset = ''
    patch = { ac:true }
    message = `空调温度已设定为 ${options.target}°C`
  } else {
    options.preset = presets[value].id
    if (value !== 2) {
      options.target = value === 0 ? 18 : 26
      options.seat = value === 0 ? 0 : 2
    }
    patch = { ac: value !== 2, sunroof: value === 2, windows: value !== 1 }
    message = presets[value].status
  }
  adjusting.value = true
  try {
    if (patch) await props.simulate(patch)
    climate.value = options
    emit('log',message)
    emit('notice','模拟 · '+message)
  } catch { emit('notice','车模设置未生效，请重试') }
  finally { adjusting.value = false }
}
</script>

<template>
  <main class="stack gap16">

    <section class="panel glass stack gap16" aria-label="智能空调与预设模式">
      <div class="between gap8">
        <RouterLink to="/climate"><h2 class="row gap4"><Thermometer class="accent" :size="18" />智能空调预设 <small v-if="!preview">模拟</small></h2></RouterLink>
        <span class="pill chip"><span class="label-sm" :class="mode?.id === 'winter' ? 'amber' : car.ac || mode ? 'accent' : 'muted'">{{ status }}</span></span>
      </div>
      <div class="between thermostat gap16">
        <button class="pill round" aria-label="降低设定温度" @click="adjust('temp', -1)"><Minus :size="20" /></button>
        <div class="stack">
          <span class="display">{{ climate.target }}°C</span>
          <span class="body-sm muted">{{ mode?.desc ?? '自动恒温 · 外循环' }}</span>
        </div>
        <button class="pill round" aria-label="升高设定温度" @click="adjust('temp', 1)"><Plus :size="20" /></button>
      </div>
      <div class="grid3 gap8">
        <button v-for="(item, i) in presets" :key="item.id" class="control stack gap8" :class="item.id === mode?.id ? 'active' : 'glass'" @click="adjust('preset', i)">
          <component :is="item.icon" :size="20" :class="item.color" />
          <span class="stack gap4"><span class="label-lg">{{ item.label }}</span><span class="body-sm brief">{{ item.brief }}</span></span>
        </button>
      </div>
      <div class="between gap8 divided">
        <span class="row gap4 body-md"><Armchair class="amber" :size="18" />主驾座椅加热</span>
        <div class="pill segment row gap4 muted">
          <button v-for="(level, i) in ['关', '1档', '2档']" :key="level" class="chip" :aria-pressed="climate.seat === i" @click="adjust('seat', i)">
            <span class="label-sm">{{ level }}</span>
          </button>
        </div>
      </div>
    </section>
    <section class="glass panel stack gap12" aria-label="四轮胎压与胎温监测">
      <div class="between">
        <h2 class="row gap4"><CircleGauge class="accent" :size="18" />四轮胎压监测</h2>
        <button class="accent body-sm" @click="emit('records','pressure')">{{ preview?'四轮状态正常':'胎压健康' }}<ChevronRight v-if="!preview" class="inline-arrow" :size="14" /></button>
      </div>
      <div class="chassis grid3 gap8">
        <div v-for="side in [0, 1]" :key="side" class="stack gap8">
          <div v-for="wheel in [side, side + 2]" :key="wheel" class="pill stack gap4 wheel">
            <span class="body-sm muted">{{ wheels[wheel] }}</span>
            <span class="mono-md">{{ car.tires?.[wheel] == null ? '--' : (car.tires[wheel] / 100).toFixed(1) }} <span class="body-sm muted">bar</span></span>
            <span class="mono-sm accent">{{ car.tireTemps?.[wheel] ?? '--' }}°C</span>
          </div>
        </div>
        <svg viewBox="0 0 90 160" width="64" height="120" aria-hidden="true">
          <rect x="20" y="14" width="50" height="132" rx="18" fill="var(--shade)" stroke="var(--edge)" stroke-width="1.5" />
          <path d="M28 42 L62 42 L58 64 L32 64 Z" fill="var(--line)" />
          <path d="M32 108 L58 108 L60 128 L30 128 Z" fill="var(--line)" />
          <line x1="45" y1="34" x2="45" y2="128" stroke="var(--edge)" stroke-width="1.5" stroke-dasharray="3 3" />
          <rect v-for="i in 4" :key="i" :x="i % 2 ? 11 : 71" :y="i < 3 ? 28 : 106" width="8" height="24" rx="3" :fill="car.tires?.[i-1] == null ? '#9ba6b8' : 'var(--text)'" />
        </svg>
      </div>
    </section>
    <section aria-label="维保与违章服务" class="grid2 gap12">
      <button class="glass summary" @click="emit('records','history')">
        <div class="between"><span class="label-md muted">下次保养</span><Wrench class="amber" :size="18" /></div>
        <p class="headline mono">{{ maintenance.value?.remaining?.toLocaleString('en-US') ?? '--' }} <span class="body-sm muted">km</span></p>
        <span class="body-sm muted">{{ maintenance.pending ? '加载中…' : maintenance.error ? '查看并重试' : maintenance.value?.date || '查看保养记录' }}</span>
      </button>
      <button class="glass summary" @click="emit('records','violations')">
        <div class="between"><span class="label-md muted">违章查询</span><ShieldCheck class="accent" :size="18" /></div>
        <p class="title">{{ preview ? '暂无违章' : '查询记录' }}</p><small>查看违章详情<ChevronRight class="inline-arrow" :size="14" /></small>
      </button>
    </section>

  </main>
</template>

<style scoped>
.thermostat, .chassis { padding-block: 4px; align-items: center; }
.thermostat .round { width: 40px; height: 40px; }
.thermostat .stack { text-align: center; }
.brief { color: var(--muted); font-size: 12px; text-wrap: balance; }
.chassis svg { grid-area: 1 / 2; justify-self: center; max-width: 100%; }
.wheel { border-radius: 12px; padding: 8px 10px; }
.mono { font-family: 'Space Mono', monospace; }
.control { min-height:92px; }
button.summary { text-align:left; min-height:92px; align-items:stretch; }
@media (max-width: 374px) {
  .segment .chip { padding-inline: 7px; }
  .wheel, .control { padding-inline: 7px; }
  .grid3 { gap: 6px; }
  .wheel .mono-md { font-size: 14px; }
}
</style>
