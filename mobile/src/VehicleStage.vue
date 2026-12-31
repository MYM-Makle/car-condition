<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, onActivated, ref, shallowRef } from 'vue'
import { Rotate3d, Sun, Camera, TriangleAlert } from '@lucide/vue'
import type { Condition } from './changan.ts'

const EadoView = defineAsyncComponent(() => import('./EadoView.vue'))
const scene = ref<InstanceType<typeof EadoView>>()
const props = defineProps<{ car: Partial<Condition>; plate?: string; slit:boolean; preview:boolean }>()
const emit = defineEmits<{
  control: ['sunroof' | 'lights' | 'windows' | 'trunk' | 'ac' | 'doors' | 'hood', number?]
  notice: [string]
}>()
const preview = props.preview
const view = ref(0)
const index = ref(0)
const captured = ref(false)
const failed = ref(false)
const free = ref(false)
const flash = ref(0)
const hazards = ref(false)
const labelsByPart = { windows: '四窗', sunroof: '天窗', trunk: '尾箱' }
const hotspots = shallowRef<{ key: keyof typeof labelsByPart; left: number; top: number }[]>([])
const wheelNames = ['左前','右前','左后','右后']
const wheels = shallowRef<{ index:number; left:number; top:number }[]>([])
const cabinPoints = shallowRef<{ key:number; left:number; top:number }[]>([])
const lockFlash = ref(0)
const exterior = [[50, 6], [0, 1], [-62, 6], [90, 1.5], [12, 46]]
const cabin = [[0, -4, 80], [-36, -12, 64], [0, 56, 78], [180, -6, 76]]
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

onActivated(async () => {
  changeView(0)
  hazards.value = false
  await nextTick()
  scene.value?.driveIn()
})

function cycle() {
  changeView(view.value, free.value ? 0 : (index.value + 1) % labels[view.value].length)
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
  if (key === 'ac' && view.value === 1) return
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
    <div class="photo" :class="{ exterior: view === 0 }">
      <img v-if="view === 2" src="/eado/panorama.jpg" alt="逸动 PLUS 俯视示意图" draggable="false" @click="cycle"
        :style="{ transform: ['none', 'scale(1.35) translateX(14%)', 'scale(1.35) translateX(-14%)'][index] }" />
      <img v-else-if="failed" :src="view ? '/eado/interior.jpg' : '/eado/eado-plus.webp'" alt="逸动 PLUS 参考图" />
      <EadoView ref="scene" v-show="view < 2 && !failed" :slit="slit" :inside="view === 1" :pose="pose" :car="car" :plate="plate" :flash="flash" @cabin-points="cabinPoints = $event"
        :hazards="hazards && view === 0" :lock-flash="lockFlash" @hotspots="hotspots = $event" @wheels="wheels = $event"
        @failed="failed = true" @rotate="free = true" @part="(key, door) => emit('control', key, door)" />
      <button class="pill chip row gap4 label-sm angle" @click="cycle">
        <Rotate3d class="accent" :size="14" />{{ angle }}
      </button>
      <template v-if="view === 0">
        <div v-for="{ index: wheelIndex, left, top } in failed ? [] : wheels" :key="wheelIndex" class="hotspot wheel"
          :style="{ left:left+'px', top:top+'px' }" role="group" :aria-label="wheelNames[wheelIndex]+'胎压（bar）'">
          <span class="pill">{{ car.tires?.[wheelIndex] == null ? '--' : (car.tires[wheelIndex] / 100).toFixed(1) }}</span>
        </div>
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
        <button v-for="point in failed ? [] : cabinPoints" :key="point.key" class="hotspot"
          @pointerdown="scene?.pointerDown($event)" @pointermove="scene?.drag($event)" @pointerup="scene?.pointerUp($event)" @pointercancel="scene?.pointerUp($event)"
          :style="{ left: point.left+'px', top: point.top+'px' }" :aria-pressed="point.key === 4 ? car.ac ?? undefined : !free && index === point.key"
          :aria-label="labels[1][point.key] ?? '空调'" @click="point.key === 4 ? emit('control','ac') : changeView(1,point.key)">
          <span class="pill label-sm">{{ labels[1][point.key] ?? '空调' }}</span>
        </button>
      </template>
      <template v-else>
        <RouterLink v-if="!preview" class="pill chip row gap4 label-sm upper-right" to="/records/media"><Camera class="accent" :size="14" />历史照片</RouterLink>
        <button v-else class="pill chip row gap4 label-sm upper-right" @click="capture"><Camera class="accent" :size="14" />模拟拍照</button>
        <button class="pill chip row label-sm lower-left" @click="index = 1">前视广角</button>
        <button class="pill chip row label-sm lower-right" @click="index = 2">后视广角</button>
      </template>
    </div>
    <div class="view-picker">
      <div class="pill segment row gap4" role="tablist" aria-label="3D 视角切换">
        <button v-for="(label, i) in ['外观', '座舱', '360°']" :key="label" class="chip" role="tab"
          :aria-selected="view === i" @click="changeView(i)"><span class="label-md">{{ label }}</span></button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.photo { height:228px; position:relative; overflow:hidden; }
.photo::before { content:''; position:absolute; inset:0; background:var(--studio,radial-gradient(ellipse at 50% 57%, #444c59 0%, #1b202a 48%, #090c12 82%));
  mask-image:linear-gradient(transparent,#000 28%,#000 72%,transparent); }
.photo:not(.exterior) :deep(canvas), .photo:not(.exterior) img { mask-image:linear-gradient(transparent,#000 18%,#000 72%,transparent); }
.photo:not(.exterior) .hotspot { touch-action:none; }
.photo img { width: 100%; height: 100%; object-fit: cover; cursor: pointer; touch-action: pan-y; transition: transform .5s; }
.photo > button, .lamps { position: absolute; }
.lamps [aria-pressed=true] { color: var(--danger); border-color: currentColor; background: var(--raised); }
.exterior :deep(canvas), .exterior img { height:192px; mask-image:linear-gradient(#000 83%,transparent); }
.hotspot { width: 30px; height: 30px; margin: -15px; display: grid; place-items: center; border-radius: 50%; }
.hotspot::before { content: ''; width: 9px; height: 9px; background: #fff; border: 2px solid #243445bb; border-radius: 50%; --halo: #ffffff60; box-shadow: 0 0 0 1px var(--halo), 0 1px 2px #0006; }
.hotspot[aria-pressed=true]::before { background: #00b889; border-color: white; --halo: #00b88966; }
@media (prefers-reduced-motion: no-preference) {
  .hotspot::before { animation: breathe 1.4s ease-in-out infinite alternate; }
  @keyframes breathe { to { box-shadow: 0 0 0 2.5px var(--halo), 0 1px 2px #0006; } }
}
.hotspot span { display: none; position: absolute; bottom: 29px; padding: 3px 8px; white-space: nowrap; pointer-events: none; }
.hotspot:is(:hover,:focus-visible,:active) span { display: block; }
.wheel { position:absolute; pointer-events:none; }
.wheel span { display:block; bottom:24px; font-size:11px; line-height:14px; padding:1px 5px; font-variant-numeric:tabular-nums; }
.lamps { gap: 6px; left: 16px; bottom: 34px; }
.lamps .lucide-sun { color: #fbbf24; }
.angle { left: 16px; top: 16px; }
.upper-right { right: 16px; top: 16px; }
.lower-left { left: 16px; bottom: 64px; }
.lower-right { right: 16px; bottom: 64px; }
.view-picker { position:relative; margin:-24px 16px 0; }
.view-picker button { flex:1; }
@media (max-width: 359px) {
  .angle { left: 8px; top: 4px; }
  .upper-right { top: 45px; }
  .chip { padding-inline: 8px; }
}
</style>
