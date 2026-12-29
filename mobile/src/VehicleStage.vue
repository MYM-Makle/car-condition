<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef } from 'vue'
import { Rotate3d, Sun, Snowflake, Armchair, Leaf, Camera, CarFront, TriangleAlert } from '@lucide/vue'
import type { Condition } from './changan.ts'

const EadoView = defineAsyncComponent(() => import('./EadoView.vue'))
const props = defineProps<{ car: Partial<Condition>; plate?: string; seat: number; fragrance: boolean; target: number; slit:boolean; preview:boolean }>()
const emit = defineEmits<{
  control: ['sunroof' | 'lights' | 'windows' | 'trunk' | 'ac' | 'seat' | 'fragrance' | 'doors' | 'hood', number?]
  notice: [string]
}>()
const preview = props.preview
const view = ref(0)
const index = ref(0)
const captured = ref(false)
const ready = ref(false)
const failed = ref(false)
const free = ref(false)
const flash = ref(0)
const hazards = ref(false)
const labelsByPart = { windows: '四窗', sunroof: '天窗', trunk: '尾箱' }
const hotspots = shallowRef<{ key: keyof typeof labelsByPart; left: number; top: number }[]>([])
const lockFlash = ref(0)
const exterior = [[50, 6], [0, 1], [-62, 6], [90, 1.5], [12, 46]]
const cabin = [[0, -4, 72], [-26, -10, 68], [0, 46, 78], [180, -6, 76]]
const labels = [ ['前45°', '侧身轮廓', '车尾', '星瞳前脸', '车顶'], ['中控双联屏', '主驾位', '全景天窗', '后排空间'], ['俯瞰全景', '前视广角', '后视广角'] ]
const pose = shallowRef(exterior[0])
const angle = computed(() => {
  if (view.value === 2) return `${labels[2][index.value]} · ${captured.value ? '模拟拍摄' : preview ? '09:05' : '示意图'}`
  if (failed.value) return '静态示意图'
  if (free.value) return '重置视角'
  return `${labels[view.value][index.value]} · ${view.value ? '拖动旋转' : '点击换视角'}`
})

function changeView(to: number, preset = 0) {
  index.value = preset
  free.value = false
  view.value = to
  if (to < 2) pose.value = [...(to === 0 ? exterior : cabin)[preset]]
}

function cycle() {
  changeView(view.value, free.value || view.value === 1 ? 0 : (index.value + 1) % labels[view.value].length)
}

function capture() {
  index.value = 0
  captured.value = true
  emit('notice', '已模拟拍照，未访问车辆摄像头')
}

function focusPart(key: string, door?: number) {
  if (key === 'lights' || key === 'locked') {
    if (view.value !== 0) changeView(0)
    if (key === 'lights') flash.value++
    else lockFlash.value++
    return
  }
  if (key === 'seat' || key === 'fragrance' || (key === 'ac' && view.value === 1)) return
  if (door !== undefined || key === 'hood') return
  if (key === 'ac') changeView(1)
  else if (key === 'trunk') changeView(0, 2)
  else if (key === 'sunroof') changeView(0, 4)
  else if (key === 'windows') changeView(0, 1)
  else changeView(0)
}
defineExpose({ focusPart })

function opening(key: 'sunroof' | 'windows' | 'trunk' | 'doors') {
  const value = props.car[key]
  if (value == null) return '--'
  if (value && preview && (key === 'windows' || key === 'sunroof')) return key === 'windows' ? (props.slit?'留缝':'开') : '起翘'
  return value ? '开' : '关'
}
</script>

<template>
  <section class="vehicle-stage" aria-label="车辆视图">
    <div v-show="view !== 3" class="photo" :class="{ exterior: view === 0 }">
      <img v-if="view === 2" src="/eado/panorama.jpg" alt="逸动 PLUS 俯视示意图" draggable="false" @click="cycle"
        :style="{ transform: ['none', 'scale(1.35) translateX(14%)', 'scale(1.35) translateX(-14%)'][index] }" />
      <img v-else-if="!ready || failed" :src="view ? '/eado/interior.jpg' : '/eado/eado-plus.webp'" alt="逸动 PLUS 参考图" />
      <EadoView v-show="view < 2 && !failed" :slit="slit" :inside="view === 1" :pose="pose" :car="car" :plate="plate" :flash="flash" :seat="seat" :fragrance="fragrance"
        :hazards="hazards && view === 0" :lock-flash="lockFlash" @hotspots="hotspots = $event"
        @ready="ready = true" @failed="failed = true" @rotate="free = true" @part="(key, door) => emit('control', key, door)" />
      <div class="vignette" />
      <button class="pill chip row gap4 label-sm angle" @click="cycle">
        <Rotate3d class="accent" :size="14" />{{ angle }}
      </button>
      <template v-if="view === 0">
        <button v-for="point in failed ? [] : hotspots" :key="point.key" class="hotspot"
          :style="{ left: point.left+'px', top: point.top+'px' }" :aria-pressed="car[point.key] ?? undefined"
          :aria-label="labelsByPart[point.key]+' · '+opening(point.key)" @click="emit('control', point.key)">
          <span class="pill label-sm">{{ labelsByPart[point.key] }} · {{ opening(point.key) }}</span>
        </button>
        <div class="row gap8 lamps">
          <button class="pill chip row gap4 label-sm lower-left" :disabled="failed" @click="emit('control', 'lights')"><Sun :size="14" />闪灯</button>
          <button class="pill chip row gap4 label-sm" :aria-pressed="hazards" :disabled="failed" @click="hazards = !hazards"><TriangleAlert class="danger" :size="14" />双闪</button>
        </div>
      </template>
      <template v-else-if="view === 1">
        <button class="pill chip row gap4 label-sm upper-right" :class="{ active: car.ac }" @click="emit('control', 'ac')">
          <Snowflake class="accent" :size="14" />空调 · {{ car.ac == null ? '--' : car.ac ? '运行' : '待机' }}{{ preview ? ` ${target}°C` : '' }}
        </button>
        <button class="pill chip row gap4 label-sm lower-left" :class="{ active: seat }" @click="emit('control', 'seat')">
          <Armchair class="amber" :size="14" />座椅加热 · {{ seat ? `${seat}档` : '关' }}
        </button>
        <button class="pill chip row gap4 label-sm lower-right" :class="{ active: fragrance }" @click="emit('control', 'fragrance')"><Leaf class="accent" :size="14" />香氛 · {{ fragrance ? '运行中' : '关' }}</button>
        <div class="presets row gap4">
          <button v-for="(label, i) in labels[1]" :key="label" class="pill chip label-sm" :class="{ active: !free && index === i }" @click="changeView(1,i)">{{ label }}</button>
        </div>
      </template>
      <template v-else>
        <button class="pill chip row gap4 label-sm upper-right" @click="capture"><Camera class="accent" :size="14" />远程拍照</button>
        <button class="pill chip row label-sm lower-left" @click="index = 1">前视广角</button>
        <button class="pill chip row label-sm lower-right" @click="index = 2">后视广角</button>
      </template>
    </div>
    <div v-if="view === 3" class="pressures stack">
      <div class="between"><span class="label-md">四轮胎压实时透视</span><span class="mono-sm accent">电瓶 {{ car.voltage ?? '--' }}V{{ preview ? ' · 正常' : '' }}</span></div>
      <div class="grid2 gap12">
        <div v-for="(wheel, i) in ['左前轮', '右前轮', '左后轮', '右后轮']" :key="wheel" class="glass between">
          <span class="body-sm muted">{{ wheel }}</span><span class="mono-md">{{ car.tires?.[i] == null ? '--' : (car.tires[i] / 100).toFixed(1) }} bar</span>
        </div>
      </div>
    </div>
    <div class="view-picker between gap8">
      <div class="pill segment row gap4" role="tablist" aria-label="3D 视角切换">
        <button v-for="(label, i) in ['外观', '座舱', '360°', '胎压']" :key="label" class="chip" role="tab"
          :aria-selected="view === i" @click="changeView(i)"><span class="label-md">{{ label }}</span></button>
      </div>
      <button v-if="view === 1" class="pill chip row gap4 label-sm" @click="changeView(0)"><CarFront class="accent" :size="13" />回到车身</button>
      <button v-else class="pill chip row gap4 label-sm" @click="changeView(1)"><Armchair class="accent" :size="13" />进座舱</button>
    </div>
  </section>
</template>

<style scoped>
.photo, .pressures { height: 192px; position: relative; overflow: hidden; }
.photo { background: var(--studio,radial-gradient(ellipse at 50% 57%, #444c59 0%, #1b202a 48%, #090c12 82%)); }
.photo img { width: 100%; height: 100%; object-fit: cover; cursor: pointer; touch-action: pan-y; transition: transform .5s; }
.photo > button, .lamps { position: absolute; }
.lamps [aria-pressed=true] { color: var(--danger); border-color: currentColor; background: var(--raised); }
.presets { position: absolute; bottom: 36px; left: 0; right: 0; justify-content: center; }
.presets button { padding: 6px 9px; }
.photo:has(.presets) .lower-left, .photo:has(.presets) .lower-right { bottom: 82px; }
.photo.exterior { height: 228px; }
.exterior :deep(canvas), .exterior img { height: 192px; }
.hotspot { width: 30px; height: 30px; margin: -15px; display: grid; place-items: center; border-radius: 50%; }
.hotspot::before { content: ''; width: 9px; height: 9px; background: #fff; border: 2px solid #243445bb; border-radius: 50%; box-shadow: 0 0 0 4px #ffffff50, 0 1px 6px #0008; }
.hotspot[aria-pressed=true]::before { background: #00b889; border-color: white; box-shadow: 0 0 0 5px #00b88955; }
.hotspot span { display: none; position: absolute; bottom: 29px; padding: 3px 8px; white-space: nowrap; pointer-events: none; }
.hotspot:is(:hover,:focus-visible,:active) span { display: block; }
.lamps { gap: 6px; left: 16px; bottom: 34px; }
.lamps .lucide-sun { color: #fbbf24; }
.angle { left: 16px; top: 16px; }
.upper-right { right: 16px; top: 16px; }
.lower-left { left: 16px; bottom: 64px; }
.lower-right { right: 16px; bottom: 64px; }
.pressures { padding: 8px 16px 56px; }
.pressures .grid2 { margin: auto 0; }
.pressures .glass { padding: 12px; border-radius: 14px; }
.view-picker { position: relative; margin-top: -24px; padding: 0 16px; }
.view-picker .pill { color: var(--text); }
@media (max-width: 359px) {
  .angle { left: 8px; top: 4px; }
  .photo, .pressures { height: 192px; }
  .upper-right { top: 45px; }
  .chip { padding-inline: 8px; }
  .pressures .glass { padding-inline: 7px; }
  .pressures .mono-md { font-size: 14px; }
}
</style>
