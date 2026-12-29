<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ApiError, type Condition, type Vehicle } from './changan.ts'
import { LockOpen, Lock, CarFront, RefreshCw, MapIcon, LocateFixed, Wrench, ScanHeart, User, Power, Snowflake, BriefcaseBusiness, BluetoothConnected, ChevronRight, Sun, MapPin, ShieldCheck, CircleCheck, RadioTower } from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import type VehicleStage from './VehicleStage.vue'
import { useReading } from './useReading.ts'
import type { ReadVehicle, Resource, Readings } from './readings.ts'

const props = defineProps<{ vehicle: Vehicle; data?: Condition; loading: boolean; error: string; read: ReadVehicle; demo: boolean; simulate:(patch:Partial<Condition>)=>Promise<void> }>()
const emit = defineEmits<{ refresh: [] }>()
const route = useRoute()
const router = useRouter()
const preview = import.meta.env.MODE === 'h5' || props.demo
const nav = [
  { id: 'home', label: '车控', icon: CarFront, action: RefreshCw, title: '刷新车况' },
  { id: 'find', label: '寻车', icon: MapIcon, action: LocateFixed, title: '刷新定位' },
  { id: 'service', label: '服务', icon: Wrench, action: ScanHeart, title: '全车体检' },
  { id: 'mine', label: '我的', icon: User, action: null, title: '' },
]
const page = computed(() => nav.find(item => item.id === route.name) ?? nav[0])
const model = ref<Partial<Condition>>({})
const car = computed<Partial<Condition>>(() => ({ ...props.data, ...model.value }))
async function simulateModel(patch: Partial<Condition>) {
  if (patch.windows != null && !props.demo) patch.windowSides = Array(4).fill(patch.windows)
  if (preview) return props.simulate(patch)
  if (patch.engine != null) patch.headlights = patch.positionLights = patch.engine
  Object.assign(model.value, patch)
}
watch(() => props.data, () => { model.value = {} })
const scrolled = ref(false)
const parking = useReading(props.read,'location')
const selectedTrip = ref<Readings['trips'][number]>()
const selectedCheck = ref<Readings['inspection']>()
const toast = ref('')
const busy = ref(false)
const stage = ref<InstanceType<typeof VehicleStage>>()
let hideTimer: number
const mode = ref('蓝牙')
const slit = ref(false)
const windowActions = ['开窗','关窗','车窗留缝','天窗翘起','关闭天窗']
const windowActive = computed(() => [car.value.windows && !slit.value,car.value.windows === false,car.value.windows && slit.value,car.value.sunroof,car.value.sunroof === false])
const climate = ref({ target: 24, seat: 0, fragrance: false, preset: '', fan: 3, modes: ['A/C','吹面','定时备车'], time: '08:00' })
const logs = ref<{label:string;time:string}[]>([])
function logAction(label:string) {
  logs.value.unshift({ label, time:new Date().toLocaleTimeString('zh-CN',{hour12:false}) })
  logs.value.length = Math.min(logs.value.length,20)
}
const electric = computed(() => props.vehicle.isNev || (car.value.fuelRange == null && car.value.electricRange != null))
const range = computed(() => electric.value ? car.value.electricRange : car.value.fuelRange)
const month = useReading(props.read,'month')
const tankCapacity = 55
const estimatedFuel = computed(() => {
  const distance = car.value.fuelRange
  const average = month.value?.fuel
  if (electric.value || distance == null || distance < 0 || average == null || average <= 0) return null
  return Math.min(tankCapacity, distance * average / 100)
})
const liters = computed(() => estimatedFuel.value ?? car.value.fuelLiters)
const level = computed(() => electric.value ? car.value.battery : liters.value == null ? car.value.fuelPercent : Math.round(liters.value / tankCapacity * 100))
const lockLabel = computed(() => car.value.locked == null ? '--' : car.value.locked ? '已闭锁' : '已解锁')
const heading = computed(() => {
  const { name, trim } = props.vehicle
  switch (page.value.id) {
    case 'find': return ['寻车与轨迹', parking.pending ? '定位中' : parking.value ? '定位在线' : '暂无定位', trim, parking.value?.updated || '暂无定位时间']
    case 'service': return ['座舱与车况', preview ? '68 项正常' : '车况查询', trim, `电瓶 ${car.value.voltage ?? '--'}V${preview ? ' · 胎压均衡' : ''}`]
    case 'mine': return ['我的车辆', preview ? '已认证' : '已登录', preview && !electric.value ? '2021款 逸动 PLUS 旗舰版' : `${name} ${trim}`]
    default: return [name, lockLabel.value, trim, props.loading ? '更新中' : car.value.updated?.replace(/^\d{4}-/,'') || '暂无更新时间']
  }
})
const controls = computed(() => {
  const c = car.value
  return [
    { key: 'locked', icon: c.locked === false ? LockOpen : Lock, label: c.locked ? '解锁车门' : '一键闭锁' },
    { key: 'engine', icon: Power, label: c.engine ? '远程熄火' : '远程启动' },
    { key: 'ac', icon: Snowflake, label: c.ac ? '关闭空调' : '开启空调' },
    { key: 'windows', label: c.windows ? '一键关窗' : '开窗' },
    { key: 'sunroof', label: c.sunroof ? '关闭天窗' : '天窗起翘' },
    { key: 'trunk', icon: BriefcaseBusiness, label: c.trunk ? '关后备箱' : '开后备箱' },
  ] as const
})
type Control = typeof controls.value[number]['key'] | 'lights' | 'doors' | 'seat' | 'fragrance' | 'hood'

function notice(message: string) {
  clearTimeout(hideTimer)
  toast.value = message
  hideTimer = window.setTimeout(() => { toast.value = '' }, 2400)
}

async function control(key: Control, door?: number, action?: number) {
  if (key !== 'lights') {
    if (busy.value || props.loading) return
    if (key === 'locked' && !car.value.locked && car.value.doors) return notice('请先关闭车门')
    busy.value = true
  }
  if (route.name !== 'home') {
    await router.replace('/home')
    await nextTick()
  }
  stage.value?.focusPart(key, door)
  if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'smooth' })
  if (key === 'lights') return logAction('闪灯鸣笛')
  const channel = mode.value === '蓝牙' ? '蓝牙直连' : '4G远程'
  const label = action != null ? windowActions[action] : controls.value.find(item => item.key === key)?.label ?? ({seat:'座椅加热',fragrance:'香氛',doors:'车门',hood:'引擎盖'} as Record<string,string>)[key]
  const state = climate.value
  let patch:Partial<Condition> | undefined
  if (key === 'seat') state.seat = (state.seat + 1) % 3
  else if (key === 'fragrance') state.fragrance = !state.fragrance
  else if (key === 'doors') {
    const doors = [0, 1, 2, 3].map(i => door == null ? !car.value.doors : i === door ? !car.value.doorSides?.[i] : !!car.value.doorSides?.[i])
    patch = { doorSides: doors, doors: doors.some(Boolean), locked: false }
  }
  else {
    patch = { [key]: action == null ? !car.value[key] : [0,2,3].includes(action) }
  }
  try {
    if (patch) await simulateModel(patch)
    if (key === 'windows') slit.value = action === 2
    if (key === 'ac') state.preset = ''
    logAction(channel+' · '+label)
  } catch (error) { notice(error instanceof ApiError ? error.message : '模拟失败') }
  finally { busy.value = false }
}

function openRecord(kind:Resource) {
  void router.push({name:kind})
}

function refresh() {
  if (page.value.id === 'service') return router.push('/scan')
  if (page.value.id === 'home') {
    emit('refresh')
    if (!electric.value && !month.pending) void month.load()
  }
  if (!parking.pending) void parking.load()
}

let refreshing = false
watch(() => props.loading, loading => {
  if (loading) refreshing = true
  else if (refreshing && !props.error) {
    notice('已同步最新车况数据')
  }
})

watch(() => route.name, name => {
  if ((name === 'find' || (!electric.value && (name === 'home' || name === 'status'))) && !month.pending && !month.value) void month.load()
  if ((name === 'home' || name === 'find') && !parking.pending && !parking.value) void parking.load()
  if (name === 'trip' && !selectedTrip.value) void router.replace('/find')
  if (name === 'check' && !selectedCheck.value) void router.replace('/records/diagnosis')
  if (route.meta.tab) document.title = `逸动云控 · ${page.value.label}${preview ? '（模拟数据）' : ''}`
},{immediate:true})

function onScroll() {
  scrolled.value = window.scrollY > 2
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  clearTimeout(hideTimer)
})
</script>

<template>
  <header v-if="route.meta.tab" class="topbar between gap8" :class="[page.id,{ scrolled }]">
    <div class="stack gap4 vehicle-title">
      <div class="row gap8">
        <h1><button aria-label="切换车辆" @click="router.push('/vehicles')">{{ heading[0] }}</button></h1>
        <span class="pill badge row gap4 label-sm" :class="{ danger: !demo && page.id === 'home' && car.locked === false }" role="status">
          <i class="dot" />{{ demo ? '联调模拟' : page.id==='home' && Object.keys(model).length ? '车模预览' : heading[1] }}
        </span>
      </div>
      <div class="subtitle row gap8 muted">
        <span v-if="heading[2]" class="body-sm">{{ heading[2] }}</span>
        <span v-if="heading[2] && heading[3]" aria-hidden="true">|</span>
        <span v-if="heading[3]" class="body-sm">{{ heading[3] }}</span>
      </div>
    </div>
    <div class="row gap8 tools">
      <div v-if="page.id==='home'" class="pill row channels" role="group" aria-label="控车方式">
        <button v-for="channel in ['蓝牙','远程']" :key="channel" class="chip label-sm row gap4" :aria-pressed="mode===channel" @click="mode=channel; notice('已切换至'+(channel==='蓝牙'?'蓝牙近场直连':'4G 云端远程')+' · 模拟')">
          <BluetoothConnected v-if="channel==='蓝牙'" :size="13" /><RadioTower v-else :size="12" />{{ channel }}
        </button>
      </div>
      <button v-else class="pill chip row gap4 label-sm" @click="openRecord('keyShares')"><BluetoothConnected class="accent" :size="18" />{{ preview?'钥匙':'钥匙分享' }}</button>
      <button v-if="page.action" class="pill round" :disabled="busy || (page.id === 'find' ? parking.pending : loading)" :aria-label="page.title" @click="refresh">
        <component :is="page.action" :size="20" :class="{ spin: page.id === 'find' ? parking.pending : loading }" />
      </button>
    </div>
  </header>
  <div v-if="error && (route.meta.tab || route.name === 'status')" class="failure" role="alert">{{ error }}{{ data ? '，当前为上次车况' : '' }}<button @click="emit('refresh')">重试</button></div>
  <RouterView v-slot="{ Component }">
    <KeepAlive include="VehicleStage,FindCar,MyVehicle">
      <component :is="Component" v-if="route.name === 'home'" ref="stage" :slit="slit" :preview="preview" :car="car" :plate="vehicle.modelPlate" :seat="climate.seat" :fragrance="climate.fragrance" :target="climate.target"
        @control="control" @notice="notice" />
      <component :is="Component" v-else-if="route.name === 'find'" :parking="parking" :month="month" :read="read" :electric="electric" :demo="preview"
        @notice="notice" @lights="control('lights')" @records="openRecord" @trip="(trip:Readings['trips'][number]) => { selectedTrip = trip; openRecord('trip') }" />
      <component :is="Component" v-else-if="route.name === 'service'" :car="car" :vehicle="vehicle" :read="read" :preview="preview" :simulate="simulateModel" v-model="climate" @log="(label:string) => { logAction(label); if (climate.preset) slit=climate.preset!=='winter' }" @records="openRecord" @notice="notice" />
      <component :is="Component" v-else-if="route.name === 'climate'" v-model="climate" :preview="true" :logs="logs" @log="logAction" @notice="notice" />
      <component :is="Component" v-else-if="route.name === 'scan'" />
      <component :is="Component" v-else-if="route.name === 'mine'" :vehicle="vehicle" :read="read" @records="openRecord" @notice="notice" @open="router.push('/vehicles')" />
      <component :is="Component" v-else-if="route.meta.record" :key="route.fullPath" :kind="route.name" :read="read" :electric="electric" :trip="selectedTrip" :check="selectedCheck" :preview="preview"
        :mileage="car.mileage" @details="(row:Readings['inspection']) => { selectedCheck = row; openRecord('check') }" />
      <component :is="Component" v-else-if="route.name === 'status' && data" :data="data" :is-nev="vehicle.isNev" :estimated-fuel="estimatedFuel" :level="level" />
    </KeepAlive>
  </RouterView>
  <template v-if="route.name === 'home'">
    <main class="home stack gap12">
      <button class="glass panel stack gap12 telemetry" aria-label="核心车况遥测" @click="data && router.push('/status')">
        <div class="stats">
          <span>剩余续航<b>{{ range ?? '--' }} <small>km</small></b></span>
          <span>总里程<b>{{ car.mileage == null ? '--' : car.mileage >= 10000 ? +(car.mileage/10000).toFixed(2) : car.mileage }} <small>{{ (car.mileage ?? 0)>=10000?'万':'km' }}</small></b></span>
          <span>车内/外<b>{{ car.temperature ?? '--' }}°/{{ car.outside ?? '--' }}°</b></span>
          <span>电瓶电压<b>{{ car.voltage ?? '--' }} <small>V</small></b></span>
        </div>
        <div class="stack gap4 body-sm muted">
          <div class="between">
            <span v-if="electric">电量剩余 · 约可行驶 {{ range ?? '--' }} km</span>
            <span v-else>油量剩余 · {{ estimatedFuel != null ? '约 ' : '' }}{{ liters?.toFixed(1) ?? '--' }} / {{ tankCapacity }} L</span>
            <span class="mono-sm accent">{{ level ?? '--' }}%</span>
          </div>
          <div class="range" :class="{ low: level != null && level <= 15 }"><div :style="{width:Math.min(100,Math.max(0,level ?? 0))+'%'}" /></div>
        </div>
      </button>
      <section class="stack commands" aria-label="远程车控指令">
        <div class="between">
          <h2>远程车控 <small>模拟</small></h2>
          <RouterLink class="row gap4 muted body-sm" to="/climate">空调预设<ChevronRight :size="14" /></RouterLink>
        </div>
        <div class="glass command-grid">
          <button v-for="item in [controls[0],controls[1],controls[2],controls[5]]" :key="item.key" :aria-pressed="car[item.key] ?? undefined" :aria-label="item.label" :disabled="busy || loading" @click="control(item.key)">
            <i class="round" :class="car[item.key]?'active':'pill'"><component :is="item.icon" :size="18" /></i>
            {{ item.key==='locked'?lockLabel:item.key==='engine'?(car.engine?'熄火':'启动'):item.key==='ac'?(car.ac?'关闭空调':'空调'):(car.trunk?'关尾箱':'尾箱') }}
          </button>
          <button @click="control('lights')"><i class="round pill"><Sun :size="18" /></i>闪灯</button>
          <button v-for="(label,index) in windowActions" :key="label" :aria-pressed="!!windowActive[index]" :disabled="busy || loading" @click="control(index<3?'windows':'sunroof',undefined,index)">
            <i class="round" :class="windowActive[index]?'active':'pill'">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <g v-if="index === 0"><path d="M5 19v-7.5L9.5 5H18a1 1 0 0 1 1 1v13H5z" /><path d="M5 14h14" /><path d="M12.5 8v4m0 0-2-2m2 2 2-2" /></g>
                <g v-if="index === 1"><path d="M5 19v-7.5L9.5 5H18a1 1 0 0 1 1 1v13H5z" /><path d="M5 16h14" /><path d="M12.5 13V9m0 0-2 2m2-2 2 2" /></g>
                <g v-if="index === 2"><path d="M5 19v-7.5L9.5 5H18a1 1 0 0 1 1 1v13H5z" /><path d="M7.5 8.5H19" /><path d="M11 6.7h4.5" stroke-dasharray="1.5 1.5" /></g>
                <g v-if="index === 3"><path d="M3 16.5l3.2-5c1-1.5 2.4-2.2 4.3-2.2h3.8c1.9 0 3.3.7 4.4 2.2l2.3 5" /><path d="M3 16.5h18" /><path d="M8.5 9.3l5.5-2.6" stroke-width="2" /><path d="M15.8 5.2l1.2-1.2m0 0v1.8m0-1.8h-1.8" stroke-width="1.4" /></g>
                <g v-if="index === 4"><path d="M3 16.5l3.2-5c1-1.5 2.4-2.2 4.3-2.2h3.8c1.9 0 3.3.7 4.4 2.2l2.3 5" /><path d="M3 16.5h18" /><path d="M8.5 9.3h6" stroke-width="2" /><path d="M11.5 4.2v2.6m0 0-1.4-1.3m1.4 1.3 1.4-1.3" stroke-width="1.4" /></g>
              </svg>
            </i>{{ label }}
          </button>
        </div>
      </section>
      <article class="glass card stack gap4 parking-card">
        <svg class="road" viewBox="0 0 360 104" preserveAspectRatio="xMidYMid slice" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="map-fade" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stop-color="white" stop-opacity="0.1"></stop>
              <stop offset="55%" stop-color="white" stop-opacity="0.65"></stop>
              <stop offset="100%" stop-color="white" stop-opacity="0.95"></stop>
            </linearGradient>
            <mask id="map-mask">
              <rect width="360" height="104" fill="url(#map-fade)"></rect>
            </mask>
          </defs>
          <g mask="url(#map-mask)">
            <!-- 街区与道路网格 -->
            <path d="M140 0v104M225 0v104M305 0v104M80 30h280M60 70h300" stroke="currentColor" stroke-opacity="0.22" stroke-width="1"></path>
            <path d="M165 104 C195 74, 225 52, 275 36 C308 26, 336 23, 360 19" stroke="currentColor" stroke-opacity="0.36" stroke-width="3.5" stroke-linecap="round"></path>
            <rect x="234" y="36" width="38" height="24" rx="4" fill="currentColor" fill-opacity="0.08" stroke="currentColor" stroke-opacity="0.18" stroke-width="0.8"></rect>
            <rect x="282" y="46" width="26" height="18" rx="3" fill="currentColor" fill-opacity="0.06"></rect>
            <!-- 车辆定位点光晕 -->
            <circle cx="275" cy="36" r="14" class="accent" fill="currentColor" fill-opacity="0.12"></circle>
            <circle cx="275" cy="36" r="7" class="accent" fill="currentColor" fill-opacity="0.22"></circle>
            <circle cx="275" cy="36" r="3" class="accent" fill="currentColor"></circle>
          </g>
        </svg>
        <header class="between gap8">
          <RouterLink class="row gap4" to="/find"><MapPin class="accent" :size="18" /><h3>停放位置</h3></RouterLink>
          <button v-if="parking.error" class="accent label-md" @click="parking.load()">重试定位</button>
          <span v-else class="body-sm muted">{{ parking.value?.updated || '--' }}</span>
        </header>
        <p class="body-sm muted">{{ parking.pending ? '正在读取车辆位置…' : parking.error || parking.value?.address || (parking.value?.coords ? '已获取坐标，点击导航寻车' : '暂无车辆位置') }}</p>
        <footer class="parking between gap8 divided">
          <button class="row gap4 accent label-md" @click="openRecord('diagnosis')">
            <ShieldCheck :size="18" />车检报告
          </button>
          <div class="row gap8">
            <button class="pill chip" @click="control('lights')"><span class="label-md">闪灯鸣笛</span></button>
            <RouterLink class="white chip" to="/find"><span class="label-md">导航寻车</span></RouterLink>
          </div>
        </footer>
      </article>
    </main>
  </template>
  <div v-if="toast" role="status" class="pill toast row gap8 body-sm">
    <CircleCheck class="accent" :size="18" /><span>{{ toast }}</span>
    <span v-if="preview" class="mono-sm accent">{{ busy ? 'PENDING' : '模拟' }}</span>
  </div>
  <nav v-if="route.meta.tab" aria-label="主导航">
    <div class="pill">
      <RouterLink v-for="item in nav" :key="item.id" :to="'/' + item.id" replace class="stack gap4 label-sm" :class="{active:page.id === item.id}">
        <component :is="item.icon" :size="20" />{{ item.label }}
      </RouterLink>
    </div>
  </nav>
</template>
