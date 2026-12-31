<script setup lang="ts">
import { computed, onActivated, onDeactivated, ref } from 'vue'
import { CarFront, Megaphone, Navigation, RouteIcon, ChevronRight } from '@lucide/vue'
import { formatTime } from './changan.ts'
import { useReading } from './useReading.ts'
import type { Readings, ReadVehicle } from './readings.ts'

const props = defineProps<{ read:ReadVehicle; parking:ReturnType<typeof useReading<'location'>>; month:ReturnType<typeof useReading<'month'>>; electric:boolean; demo:boolean }>()
const emit = defineEmits<{ notice: [string]; lights: []; records:['month']; trip:[Readings['trips'][number]] }>()
const preview = import.meta.env.MODE === 'h5'

const trips = useReading(props.read,'trips')
const tracking = useReading(props.read,'tracking')
const showMap = ref(false)
const fence = ref(props.demo)
const place = computed(() => props.parking.value)
const navigation = computed(() => {
  const location = place.value
  if (!location || props.demo) return ''
  if (!location.coords || !location.coordinate) return location.address ? `https://uri.amap.com/search?keyword=${encodeURIComponent(location.address)}&view=map&callnative=1` : ''
  const { lng, lat } = location.coords
  if (location.coordinate === 'wgs84') return `https://uri.amap.com/marker?position=${lng},${lat}&coordinate=wgs84&name=停车位置&callnative=1`
  return `https://uri.amap.com/navigation?to=${lng},${lat},停车位置&mode=walk&callnative=1`
})
onDeactivated(() => { showMap.value = false })
onActivated(() => {
  if (!trips.value && !trips.pending) void trips.load()
  if (!props.demo && !tracking.value && !tracking.pending) void tracking.load()
})

</script>

<template>
  <main class="stack gap16">
    <section class="glass map" aria-label="车辆实时位置地图">
      <div v-if="demo || !showMap || !place?.coords || place.coordinate!=='gaode'" class="map-view">
        <svg viewBox="0 0 390 256" width="100%" height="100%" aria-hidden="true">
          <rect width="390" height="256" fill="var(--map)" />
          <path d="M0 48 L390 62 M0 128 L390 112 M0 198 L390 212" stroke="var(--line)" stroke-width="6" />
          <path d="M68 0 L54 256 M185 0 L196 256 M298 0 L312 256" stroke="var(--line)" stroke-width="6" />
          <path d="M0 90 L390 82 M125 0 L118 256 M248 0 L254 256" stroke="rgba(155,166,184,0.08)" stroke-width="2" />
          <rect x="78" y="62" width="38" height="20" rx="4" fill="var(--raised)" />
          <rect x="206" y="128" width="48" height="54" rx="6" fill="var(--raised)" />
          <rect x="132" y="138" width="42" height="36" rx="4" fill="var(--raised)" />
          <path v-if="demo" d="M118 190 L118 122 L238 118 L238 86" fill="none" stroke="var(--accent)" stroke-width="3" stroke-dasharray="6 5" stroke-linecap="round" />
          <circle v-if="demo" cx="118" cy="190" r="10" fill="var(--line)" />
          <circle v-if="demo" cx="118" cy="190" r="5" fill="var(--accent)" />
          <circle v-if="demo || place?.coords" cx="238" cy="86" r="24" fill="var(--line)" />
          <circle v-if="demo || place?.coords" cx="238" cy="86" r="11" fill="var(--accent)" />
        </svg>
        <div class="map-labels between gap8">
          <span class="pill chip row gap4 label-sm"><CarFront class="accent" :size="14" />{{ place?.address || '停车位置' }}</span>
          <span class="pill chip label-sm accent">{{ demo?'120 m':'位置示意' }}</span>
        </div>
        <span v-if="demo" class="spot pill chip row gap4 label-sm"><i class="dot ok" />车位 B084</span>
        <div v-else class="map-prompt stack gap4">
          <span v-if="parking.pending">正在获取定位…</span>
          <template v-else-if="place?.coords">
            <span class="pill chip mono-sm">{{ place.coords.lng.toFixed(6) }}, {{ place.coords.lat.toFixed(6) }}</span>
            <button v-if="place.coordinate === 'gaode'" class="pill chip label-md" @click="showMap = true">在高德地图显示位置</button>
            <small v-else>{{ place.coordinate ? 'GPS 坐标' : '坐标系未确认，暂不可导航' }}</small>
          </template>
          <button v-else class="pill chip" @click="parking.load()">{{ parking.error || '暂无定位坐标' }} · 重试</button>
        </div>
      </div>
      <iframe v-else title="高德停车位置" class="map-view"
        :src="`https://www.amap.com/ssr/embed/place?lng=${place.coords.lng}&lat=${place.coords.lat}&name=停车位置&zoom=16&platform=pc`" referrerpolicy="no-referrer" />
      <div class="card stack gap12">
        <div v-if="place" class="stack gap4">
          <h2>{{ place.address || '暂无详细地址' }}</h2>
          <p v-if="demo" class="body-sm muted">B2 层东区 · 车位 B084 · 停车已满 2 小时 18 分</p>
          <p v-else class="body-sm muted">定位时间 {{ place.updated || '--' }}</p>
        </div>
        <div class="map-actions gap8 grid2">
          <button class="row gap4 pill label-md" @click="emit('lights')"><Megaphone class="amber" :size="18" />闪灯鸣笛</button>
          <a v-if="navigation" class="row gap4 white label-md" :href="navigation" target="_blank" rel="noreferrer noopener"><Navigation :size="18" />{{ !place?.coords || !place?.coordinate ? '高德搜索地址' : place.coordinate === 'wgs84' ? '高德查看位置' : '高德步行导航' }}</a>
          <button v-else class="row gap4 white label-md" @click="emit('notice', demo ? '演示坐标不发起导航' : '暂无可导航的位置')"><Navigation :size="18" />高德步行导航</button>
        </div>
      </div>
    </section>
    <section class="grid2 gap8" aria-label="行车统计与电子围栏">
      <button class="glass summary" aria-label="查看用车报告" @click="emit('records','month')">
        <div class="between"><span class="label-md muted">{{ preview?'本月累计里程':(month.value?.date || '月报')+' 里程' }}</span><RouteIcon class="accent" :size="18" /></div>
        <p class="month">{{ month.value?.distance?.toLocaleString('en-US') ?? '--' }} <span class="body-sm muted">km</span></p>
        <span class="body-sm muted">{{ month.error ? '查看报告并重试' : electric ? `平均电耗 ${month.value?.electric ?? '--'} kWh/100km` : `平均油耗 ${month.value?.fuel ?? '--'} L/100km` }}</span>
      </button>
      <div class="glass summary">
        <div class="between label-md muted">电子围栏<button role="switch" aria-label="切换电子围栏" :aria-checked="fence" @click="fence=!fence" /></div>
        <p class="title">{{ fence?'已开启 · 半径 2 km':'已关闭' }}</p><small>模拟 · 不发送驶离提醒</small>
      </div>
    </section>
    <section class="stack gap8" aria-label="近期行车轨迹">
      <div class="between"><h2>近期行程轨迹</h2><button class="body-sm accent" :disabled="trips.pending" @click="trips.load(); month.load(); if (!demo) tracking.load()">{{ trips.pending ? '加载中…' : '刷新行程' }}</button></div>
      <small v-if="!demo">轨迹记录：{{ tracking.pending ? '正在查询' : tracking.error || (tracking.value?.enabled == null ? '未返回状态' : tracking.value.enabled ? '已开启' : '已关闭') }}</small>
      <div v-if="trips.value?.length" class="stack gap12">
        <button v-for="(trip, i) in trips.value" :key="trip.id || i" class="glass card stack gap8" :disabled="!trip.id" @click="emit('trip',trip)">
          <div class="between">
            <span class="mono-sm muted">{{ formatTime(trip.startTime) || '--' }}{{ trip.endTime ? ' - '+trip.endTime.slice(11,16) : '' }}</span>
            <span class="score" :class="i ? 'pill' : 'active'"><span class="label-sm">{{ trip.score == null ? '行程详情' : `驾驶评分 ${trip.score}` }}<ChevronRight class="inline-arrow" :size="14" /></span></span>
          </div>
          <div class="stack gap4 body-md">
            <div class="row gap8"><i class="dot accent" />{{ trip.from || '起点未知' }}</div>
            <div class="row gap8"><i class="dot" />{{ trip.to || '终点未知' }}</div>
          </div>
          <div class="divided grid3 gap8 trip-stats">
            <div><span class="body-sm muted">里程</span><span class="mono-sm">{{ trip.distance ?? '--' }} km</span></div>
            <div><span class="body-sm muted">耗时</span><span class="mono-sm">{{ trip.minutes ?? '--' }} min</span></div>
            <div><span class="body-sm muted">百公里均耗</span><span class="mono-sm">{{ electric ? `${trip.electric ?? '--'} kWh` : `${trip.fuel ?? '--'} L` }}</span></div>
          </div>
        </button>
      </div>
      <div v-else class="glass card muted body-md">{{ trips.pending ? '正在加载…' : trips.error || '本月暂无行程数据' }}</div>
    </section>
  </main>
</template>

<style scoped>
.map { border-radius: 20px; overflow: hidden; }
.map-view { position: relative; height: 224px; background: var(--map); }
.map-labels { position: absolute; inset: 12px 12px auto; }
.spot { position: absolute; top: 48px; right: 40px; }
.map-prompt { position:absolute; inset:auto 10px 14px; align-items:center; }
.map-prompt button { white-space:normal; }
.map-actions > * { padding: 8px 0; justify-content: center; border-radius: 99px; }
iframe { width: 100%; border: none; display: block; }
button.summary, button.card { text-align: left; overflow-wrap: anywhere; align-items: stretch; }
button.card > .between { gap: 8px; flex-wrap: wrap; }
.month { font: 700 18px/24px 'Space Mono', monospace; }
.score { flex: none; border-radius: 99px; padding: 6px 10px; }
.card .dot { width: 8px; height: 8px; }
.summary { min-height:92px; }
.map-labels span:first-child { overflow:hidden; text-overflow:ellipsis; }
.trip-stats .body-sm { display: block; }
</style>
