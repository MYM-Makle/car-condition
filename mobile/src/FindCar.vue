<script setup lang="ts">
import { computed, onActivated, ref } from 'vue'
import { Megaphone, Navigation, RouteIcon, ChevronRight } from '@lucide/vue'
import { formatTime } from './changan.ts'
import { useReading } from './useReading.ts'
import type { Readings, ReadVehicle } from './readings.ts'

const props = defineProps<{ read:ReadVehicle; parking:ReturnType<typeof useReading<'location'>>; month:ReturnType<typeof useReading<'month'>>; electric:boolean; demo:boolean }>()
const emit = defineEmits<{ notice: [string]; lights: []; records:['month']; trip:[Readings['trips'][number]] }>()
const preview = import.meta.env.MODE === 'h5'

const trips = useReading(props.read,'trips')
const tracking = useReading(props.read,'tracking')
const fence = ref(props.demo)
const exploring = ref(false)
const mapRevision = ref(0)
const place = computed(() => props.parking.value)
const navigation = computed(() => {
  const location = place.value
  if (!location || props.demo) return ''
  if (!location.coords || !location.coordinate) return location.address ? `https://uri.amap.com/search?keyword=${encodeURIComponent(location.address)}&view=map&callnative=1` : ''
  const { lng, lat } = location.coords
  if (location.coordinate === 'wgs84') return `https://uri.amap.com/marker?position=${lng},${lat}&coordinate=wgs84&name=停车位置&callnative=1`
  return `https://uri.amap.com/navigation?to=${lng},${lat},停车位置&mode=walk&callnative=1`
})
const mapUrl = computed(() => {
  const location = place.value
  if (!location?.coords) return ''
  const { lng, lat } = location.coords
  if (location.coordinate === 'wgs84') {
    return `https://www.openstreetmap.org/export/embed.html?bbox=${lng-.005},${lat-.003},${lng+.005},${lat+.003}&marker=${lat},${lng}&layer=mapnik`
  }
  return `https://www.amap.com/ssr/embed/place?lng=${lng}&lat=${lat}&name=${location.coordinate ? '停车位置' : '大致位置'}&zoom=${location.coordinate ? 17 : 15}&platform=pc`
})
onActivated(() => {
  exploring.value = false
  mapRevision.value++
  if (!trips.value && !trips.pending) void trips.load()
  if (!props.demo && !tracking.value && !tracking.pending) void tracking.load()
})

</script>

<template>
  <main class="stack gap16 headerless">
    <section class="glass map" aria-label="车辆实时位置地图">
      <div v-if="mapUrl" class="map-view">
        <iframe :key="mapRevision" title="停车位置地图" :inert="!exploring" :class="{ amap: place?.coordinate !== 'wgs84' }" :src="mapUrl" referrerpolicy="no-referrer" />
        <button v-if="!exploring" class="map-preview" aria-label="查看交互地图" @click="exploring = true">
          <img src="/eado/eado-plus.webp" alt="逸动 PLUS 停车位置" />
        </button>
        <button v-else class="recenter pill chip label-sm" @click="exploring = false; mapRevision++">回到车辆</button>
      </div>
      <div v-else class="map-view map-prompt">
        <span v-if="parking.pending">正在获取定位…</span>
        <button v-else class="pill chip" @click="parking.load()">{{ parking.error || '暂无定位坐标' }} · 重试</button>
      </div>
      <div class="card stack gap12">
        <div v-if="place" class="stack gap4">
          <h2>{{ place.address || '暂无详细地址' }}</h2>
          <p v-if="demo" class="body-sm muted">B2 层东区 · 车位 B084 · 停车已满 2 小时 18 分</p>
          <div v-else class="between gap8 body-sm muted">
            <span>定位时间 {{ place.updated || '--' }}{{ place.coords && !place.coordinate ? ' · 大致位置' : '' }}</span>
            <button class="accent" :disabled="parking.pending" @click="parking.load()">{{ parking.pending ? '定位中…' : '刷新定位' }}</button>
          </div>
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
.map-prompt { display:grid; place-items:center; }
.map-actions > * { padding: 8px 0; justify-content: center; border-radius: 99px; }
iframe { width: 100%; height: 100%; border: none; display: block; }
iframe.amap { width: 142.86%; height: 142.86%; transform: scale(.7); transform-origin: top left; }
.map-preview { position:absolute; inset:0; width:100%; background:transparent; }
.map-preview img { position:absolute; left:50%; bottom:calc(50% - 9px); transform:translateX(-50%); width:52px; height:48px; object-fit:cover; background:white; border-radius:50%; box-shadow:0 2px 7px #14233755; }
.recenter { position:absolute; top:10px; right:10px; }
button.summary, button.card { text-align: left; overflow-wrap: anywhere; align-items: stretch; }
button.card > .between { gap: 8px; flex-wrap: wrap; }
.month { font: 700 18px/24px 'Space Mono', monospace; }
.score { flex: none; border-radius: 99px; padding: 6px 10px; }
.card .dot { width: 8px; height: 8px; }
.summary { min-height:92px; }
.trip-stats .body-sm { display: block; }
</style>
