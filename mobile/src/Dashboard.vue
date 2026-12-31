<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ApiError, pairedCommands, vehicleCommands, windowCommands, type Condition, type Vehicle } from './changan.ts'
import { LockOpen, Lock, CarFront, RefreshCw, MapIcon, LocateFixed, Wrench, ScanHeart, User, Power, Snowflake, BriefcaseBusiness, KeyRound, ChevronRight, Sun, MapPin, ShieldCheck, CircleCheck } from '@lucide/vue'
import { useRoute, useRouter } from 'vue-router'
import type VehicleStage from './VehicleStage.vue'
import { useReading } from './useReading.ts'
import { pinScope, pinStatus } from './windowPin.ts'
import { climateAction, type ReadVehicle, type Resource, type Readings } from './readings.ts'

import { loadControlLog, type ControlLog } from './controlLog.ts'
const props = defineProps<{ vehicle: Vehicle; expiresAt:number; data?: Condition; loading: boolean; error: string; read: ReadVehicle; demo: boolean; operateVehicle:(command:string,pin:string|null,remember:boolean)=>Promise<string>; simulate:(patch:Partial<Condition>, command?:string)=>Promise<void> }>()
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
const confirmed = ref<Partial<Condition>>({})
const car = computed<Partial<Condition>>(() => ({ ...props.data, ...confirmed.value, ...model.value }))
async function simulateModel(patch: Partial<Condition>) {
  if (patch.windows != null && !props.demo) patch.windowSides = Array(4).fill(patch.windows)
  if (preview) return props.simulate(patch)
  if (patch.engine != null) patch.headlights = patch.positionLights = patch.engine
  Object.assign(model.value, patch)
}
watch(() => props.data, (data,previous) => {
  model.value = {}
  if (!data || data.updated !== previous?.updated) confirmed.value = {}
  else if (!data.updated) {
    for (const key of ['locked','engine','trunk','windows','sunroof'] as const) {
      if (data[key] != null) delete confirmed.value[key]
    }
    if (data.windows != null) {
      delete confirmed.value.windowSides
      delete confirmed.value.simulatedSlit
    }
  }
})
const scrolled = ref(false)
const parking = useReading(props.read,'location')
const selectedTrip = ref<Readings['trips'][number]>()
const selectedCheck = ref<Readings['inspection']>()
const toast = ref('')
const busy = ref(false)
const stage = ref<InstanceType<typeof VehicleStage>>()
let hideTimer: number
const realControl = !preview
const controlPanel = ref<HTMLFormElement>()
type VehicleAction = typeof vehicleCommands[number] | NonNullable<ReturnType<typeof climateAction>>
const climateRevision = ref(0)
const pendingControl = ref<VehicleAction>()
const parked = ref(false)
const lockConfirmed = ref(false)
const airAction = computed(() => climateAction(pendingControl.value?.command ?? ''))
const engineAction = computed(() => pendingControl.value && ('engine' in pendingControl.value.patch || airAction.value?.start))
const needsLockCheck = computed(() => airAction.value?.start && props.data?.locked == null)
const awaitingSafety = computed(() => (engineAction.value && !parked.value) || (needsLockCheck.value && !lockConfirmed.value))
const blocked = computed(() => {
  const command = pendingControl.value?.command
  if (command === 'LockDoor' && props.data?.doors) return '车门未关，请先关闭车门'
  if ((command === 'OpenEngine' || airAction.value?.start) && (props.data?.hood || props.data?.doors || props.data?.trunk)) return '请先关闭车门、引擎盖和后备箱'
  if (airAction.value?.start && !props.data) return '请先刷新车况'
  if (airAction.value?.start && props.data?.locked === false) return '请先锁车并刷新车况'
  return ''
})
const controlPin = ref('')
const remember = ref(true)
const pinState = ref<'unavailable'|'saved'|'available'>('unavailable')
const controlResult = ref('')
const sending = ref('')
const showPin = ref(false)
let preparation = 0
function cancelControl() {
  preparation++
  pendingControl.value = undefined
  controlPin.value = controlResult.value = ''
  parked.value = lockConfirmed.value = showPin.value = false
}

async function prepareControl(action:VehicleAction) {
  if (busy.value || props.loading || !realControl) return
  cancelControl()
  const current = preparation
  busy.value = true
  pinState.value = await pinStatus(pinScope(props.expiresAt,props.vehicle.id)).catch(() => 'unavailable' as const)
  busy.value = false
  if (current!==preparation || !realControl || props.loading) return
  remember.value = pinState.value!=='unavailable'
  pendingControl.value = action
  if (pinState.value==='saved' && !engineAction.value && !blocked.value) return submitControl()
  await nextTick()
  controlPanel.value?.scrollIntoView({block:'nearest'})
}


function confirmClimate(command:string) {
  const action = climateAction(command)
  if (!action || busy.value || props.loading || preview) return
  return prepareControl(action)
}

async function submitControl() {
  const selected = pendingControl.value
  if (busy.value || props.loading || !selected || !realControl || blocked.value || awaitingSafety.value) return
  const savedPin = pinState.value==='saved'
  if (!savedPin && !/^\d{6}$/.test(controlPin.value)) return
  busy.value = true
  sending.value = selected.label
  showPin.value = false
  const current = preparation
  controlResult.value = ''
  const entry = logAction(selected.label)
  try {
    const operation = props.operateVehicle(selected.command,savedPin ? null : controlPin.value,remember.value)
    controlPin.value = ''
    const message = await operation
    const air = climateAction(selected.command)
    if (!air && current===preparation) {
      Object.assign(confirmed.value,selected.patch)
      if ('windows' in selected.patch) confirmed.value.windowSides = Array(4).fill(selected.patch.windows)
    }
    const saved = air && !air.start
    controlResult.value = (saved ? '云端已保存，未启动空调：' : '车辆已确认执行：')+selected.label+message
    entry.state = '成功'
    entry.reason = saved ? '云端已保存，未启动空调' : ''
    if (air) climateRevision.value++
  } catch (cause) {
    controlResult.value = cause instanceof ApiError ? cause.message : '未确认执行结果，请先核实车况'
    const code = cause instanceof ApiError ? cause.code : ''
    entry.state = ['CONTROL_FAILED','PIN_INVALID','PIN_UNAVAILABLE'].includes(code) ? '失败' : '待确认'
    if (current===preparation && (code==='PIN_INVALID' || code==='PIN_UNAVAILABLE')) {
      pinState.value = 'available'
      showPin.value = true
      parked.value = lockConfirmed.value = false
    }
    entry.reason = (code==='CONTROL_FAILED'?'长安回执：':'')+controlResult.value.replace(/[A-Za-z0-9_+/@.=-]{25,}/g,'…').slice(0,180)
    controlResult.value = selected.label+' · '+entry.state+'：'+entry.reason
  } finally {
    saveLogs()
    controlPin.value = ''
    sending.value = ''
    if (!showPin.value) pendingControl.value = undefined
    if (current!==preparation) controlResult.value = ''
    busy.value = false
  }
}
const slit = computed(() => !!car.value.simulatedSlit)
const windowActions = computed(() => [car.value.windows ? 1 : 0, 2, car.value.sunroof ? 4 : 3])
const climate = ref({ target: 24, preset: '', fan: 3, modes: ['A/C','吹面','定时备车'], time: '08:00' })
const logKey = 'eado:controls:'+props.expiresAt+':'+props.vehicle.id
const storageError = ref(false)
const logs = ref<ControlLog[]>([])
if (!preview) {
  try { logs.value = loadControlLog(logKey) } catch { storageError.value = true }
}
function saveLogs() {
  if (preview) return
  try { localStorage.setItem(logKey,JSON.stringify(logs.value)) } catch { storageError.value = true }
}
function logAction(label:string) {
  const time = new Date().toLocaleString('sv-SE',{hour12:false})
  logs.value.unshift({label,time,state:preview?'模拟':'待确认',reason:preview?'':'未收到最终回执，请核实车况'})
  logs.value.length = Math.min(logs.value.length,50)
  saveLogs()
  return logs.value[0]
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
const controls = computed(() => [
  { key:'locked', icon:car.value.locked === false ? Lock : LockOpen, label:car.value.locked === false ? '闭锁' : '解锁' },
  { key:'engine', icon:Power, label:car.value.engine ? '熄火' : '启动' },
  { key:'ac', icon:Snowflake, label:realControl ? '空调计划' : car.value.ac ? '关闭空调' : '开启空调' },
  { key:'trunk', icon:BriefcaseBusiness, label:car.value.trunk ? '关尾箱' : '开尾箱' },
] as const)
type Control = typeof controls.value[number]['key'] | 'windows' | 'sunroof' | 'lights' | 'doors' | 'hood'

function notice(message: string) {
  clearTimeout(hideTimer)
  toast.value = message
  hideTimer = window.setTimeout(() => { toast.value = '' }, 2400)
}

async function control(key: Control, door?: number, action?: number) {
  if (busy.value) return
  if (realControl && key === 'ac') return router.push('/climate')
  if (key !== 'lights') {
    if (busy.value || props.loading) return
    if (!realControl && key === 'locked' && !car.value.locked && car.value.doors) return notice('请先关闭车门')
    busy.value = true
  }
  if (route.name !== 'home') {
    await router.replace('/home')
    await nextTick()
  }
  stage.value?.focusPart(key, door)
  if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: 'smooth' })
  if (key === 'lights') return preview ? logAction('闪灯鸣笛') : notice('仅车模闪灯，未操作实车')
  const pairKey = key === 'locked' || key === 'engine' || key === 'trunk' ? key : undefined
  const selected = pairKey ? pairedCommands[pairKey][(car.value[pairKey] ?? (pairKey === 'locked')) ? 1 : 0] : action != null ? windowCommands[action]
    : key === 'windows' ? windowCommands[car.value.windows ? 1 : 0]
    : key === 'sunroof' ? windowCommands[car.value.sunroof ? 4 : 3] : undefined
  const label = selected?.label ?? controls.value.find(item => item.key === key)?.label ?? ({doors:'车门',hood:'引擎盖'} as Record<string,string>)[key]
  if (selected && realControl) {
    busy.value = false
    if (route.name !== 'home') return
    return prepareControl(selected)
  }
  const state = climate.value
  let patch:Partial<Condition> | undefined
  if (key === 'doors') {
    const doors = [0, 1, 2, 3].map(i => door == null ? !car.value.doors : i === door ? !car.value.doorSides?.[i] : !!car.value.doorSides?.[i])
    patch = { doorSides: doors, doors: doors.some(Boolean), ...(preview ? {locked:false} : {}) }
  }
  else {
    patch = selected ? { ...selected.patch } : { [key]: !car.value[key] }
  }
  try {
    if (selected && props.demo) await props.simulate(selected.patch,selected.command)
    else if (patch) await simulateModel(patch)
    if (selected) notice('模拟 · '+label+'，未操作实车')
    if (key === 'ac') state.preset = ''
    if (preview) logAction('模拟 · '+label)
  } catch (error) { notice(error instanceof ApiError ? error.message : '模拟失败') }
  finally { busy.value = false }
}

function openRecord(kind:Resource) {
  void router.push({name:kind})
}

function refresh() {
  if (page.value.id === 'service') return router.push('/scan')
  if (page.value.id === 'home') {
    confirmed.value = {}
    emit('refresh')
    if (!electric.value && !month.pending) void month.load()
  }
  if (!parking.pending) void parking.load()
}

let refreshing = false
watch(() => props.loading, loading => {
  if (loading) refreshing = !sending.value
  else if (refreshing && !props.error && !sending.value) {
    notice('已同步最新车况数据')
  }
})

watch(() => route.name, name => {
  cancelControl()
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
      <button v-if="page.id!=='home'" class="pill chip row gap4 label-sm" @click="openRecord('keyShares')"><KeyRound class="accent" :size="18" />{{ preview?'钥匙':'钥匙分享' }}</button>
      <button v-if="page.action" class="pill round" :disabled="busy || (page.id === 'find' ? parking.pending : loading)" :aria-label="page.title" @click="refresh">
        <component :is="page.action" :size="20" :class="{ spin: page.id === 'find' ? parking.pending : loading }" />
      </button>
    </div>
  </header>
  <div v-if="error && (route.meta.tab || route.name === 'status')" class="failure" role="alert">{{ error }}{{ data ? '，当前为上次车况' : '' }}<button @click="emit('refresh')">重试</button></div>
  <RouterView v-slot="{ Component }">
    <KeepAlive include="VehicleStage,FindCar,MyVehicle">
      <component :is="Component" v-if="route.name === 'home'" ref="stage" :slit="slit" :preview="preview" :car="car" :plate="vehicle.modelPlate"
        @control="control" @notice="notice" />
      <component :is="Component" v-else-if="route.name === 'find'" :parking="parking" :month="month" :read="read" :electric="electric" :demo="preview"
        @notice="notice" @lights="control('lights')" @records="openRecord" @trip="(trip:Readings['trips'][number]) => { selectedTrip = trip; openRecord('trip') }" />
      <component :is="Component" v-else-if="route.name === 'service'" :car="car" :vehicle="vehicle" :read="read" :preview="preview" :simulate="simulateModel" v-model="climate" @log="logAction" @records="openRecord" @notice="notice" />
      <component :is="Component" v-else-if="route.name === 'climate'" :key="climateRevision" v-model="climate" :preview="preview" :read="read" :car="data" :logs="logs" :busy="busy || loading" @operate="confirmClimate" @log="logAction" @notice="notice" />
      <component :is="Component" v-else-if="route.name === 'scan'" />
      <component :is="Component" v-else-if="route.name === 'controlHistory'" :logs="logs" :preview="preview" :storage-error="storageError" />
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
          <h2>远程车控 <small :class="{amber:realControl}">{{ realControl ? '实车 · 灯光仅预览' : '模拟' }}</small></h2>
          <RouterLink v-if="!preview" class="row gap4 muted body-sm" to="/control-history">操作历史<ChevronRight :size="14" /></RouterLink>
          <RouterLink v-else class="row gap4 muted body-sm" to="/climate">空调预设<ChevronRight :size="14" /></RouterLink>
        </div>
        <div class="glass command-grid">
          <button v-for="item in controls" :key="item.key" :aria-pressed="car[item.key] ?? undefined" :disabled="busy || loading" @click="control(item.key)">
            <i class="round" :class="car[item.key]?'active':'pill'"><component :is="item.icon" :size="18" /></i>
            {{ item.label }}
          </button>
          <button @click="control('lights')"><i class="round pill"><Sun :size="18" /></i>闪灯</button>
          <button v-for="index in windowActions" :key="index" :aria-pressed="index===2 ? slit : index===1 || index===4" :disabled="busy || loading" @click="control(index<3?'windows':'sunroof',undefined,index)">
            <i class="round pill">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <g v-if="index === 0"><path d="M5 19v-7.5L9.5 5H18a1 1 0 0 1 1 1v13H5z" /><path d="M5 14h14" /><path d="M12.5 8v4m0 0-2-2m2 2 2-2" /></g>
                <g v-if="index === 1"><path d="M5 19v-7.5L9.5 5H18a1 1 0 0 1 1 1v13H5z" /><path d="M5 16h14" /><path d="M12.5 13V9m0 0-2 2m2-2 2 2" /></g>
                <g v-if="index === 2"><path d="M5 19v-7.5L9.5 5H18a1 1 0 0 1 1 1v13H5z" /><path d="M7.5 8.5H19" /><path d="M11 6.7h4.5" stroke-dasharray="1.5 1.5" /></g>
                <g v-if="index === 3"><path d="M3 16.5l3.2-5c1-1.5 2.4-2.2 4.3-2.2h3.8c1.9 0 3.3.7 4.4 2.2l2.3 5" /><path d="M3 16.5h18" /><path d="M8.5 9.3l5.5-2.6" stroke-width="2" /><path d="M15.8 5.2l1.2-1.2m0 0v1.8m0-1.8h-1.8" stroke-width="1.4" /></g>
                <g v-if="index === 4"><path d="M3 16.5l3.2-5c1-1.5 2.4-2.2 4.3-2.2h3.8c1.9 0 3.3.7 4.4 2.2l2.3 5" /><path d="M3 16.5h18" /><path d="M8.5 9.3h6" stroke-width="2" /><path d="M11.5 4.2v2.6m0 0-1.4-1.3m1.4 1.3 1.4-1.3" stroke-width="1.4" /></g>
              </svg>
            </i>{{ windowCommands[index].label }}
          </button>
        </div>
        <div v-if="realControl" id="home-control" />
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
  <Teleport v-if="realControl && (route.name==='home' || route.name==='climate') && (pendingControl || sending || controlResult)" :key="String(route.name)+climateRevision" :to="route.name==='home'?'#home-control':'#climate-control'" defer>
    <form ref="controlPanel" class="glass card stack gap8 window-confirm" autocomplete="off" @submit.prevent="submitControl">
      <div v-if="sending" class="body-md" role="status">{{ sending }} · 正在处理…</div>
      <template v-else>
        <div v-if="controlResult" class="between gap8 body-sm" role="status">
          <span>{{ controlResult }}</span><button type="button" class="accent" @click="cancelControl">收起</button>
        </div>
        <p v-if="blocked" class="body-sm amber">{{ blocked }}</p>
        <template v-if="pendingControl && !blocked">
          <b class="body-md">{{ pendingControl.label }} · {{ vehicle.plate || vehicle.name }}</b>
          <label v-if="needsLockCheck" class="row gap8 body-sm amber">
            <input v-model="lockConfirmed" type="checkbox" required />
            云端未返回锁车状态。我已核实车门、引擎盖和后备箱均关闭，车辆已锁。
          </label>
          <label v-if="engineAction" class="row gap8 body-sm amber">
            <input v-model="parked" type="checkbox" required />
            {{ pendingControl.command === 'OpenEngine' || airAction?.start ? '确认车辆在室外通风处，已挂 P 挡并拉起驻车制动，车内无人。严禁在车库内启动。' : '确认车辆已停稳、挂 P 挡并拉起驻车制动，未在行驶。' }}
          </label>
          <p v-else-if="airAction" class="body-sm">仅保存到云端备车计划，不启动空调，不开启定时预约。</p>
          <p v-else class="body-sm amber">{{ 'trunk' in pendingControl.patch ? '确认车辆已停稳，尾门附近无人且开合空间充足。' : 'locked' in pendingControl.patch ? '请确认车辆已停稳，车内无人，周围安全。' : '请确认车辆已停稳，窗边无人且没有障碍物。' }}确认后将向实车发送指令。</p>
          <template v-if="pinState!=='saved'">
            <label class="field"><input v-model="controlPin" type="password" inputmode="numeric" autocomplete="off" required maxlength="6" pattern="[0-9]{6}" aria-label="六位车控密码" placeholder="请输入六位车控密码" /></label>
            <label v-if="pinState==='available'" class="row gap8 body-sm">
              <input v-model="remember" type="checkbox" />本机加密记住，后续免输、免指纹
            </label>
            <small v-else>本机安全存储不可用，此次不保存。</small>
          </template>
          <div class="grid2 gap12">
            <button type="button" class="pill" @click="cancelControl">取消</button>
            <button type="submit" class="primary" :disabled="busy || loading || awaitingSafety || (pinState!=='saved' && !/^\d{6}$/.test(controlPin))">确认{{ pendingControl.label }}</button>
          </div>
        </template>
      </template>
    </form>
  </Teleport>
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

<style scoped>
.window-confirm { scroll-margin-block:90px; overflow-wrap:anywhere; }
.window-confirm .chip { flex:1; min-height:44px; }
.window-confirm button { flex-shrink:0; }
#home-control:empty { display:none; }
.window-confirm .chip[aria-pressed=true] { background:var(--text); color:var(--bg); }
.window-confirm .field input { width:100%; min-height:44px; }
.window-confirm input[type=checkbox] { width:18px; height:18px; accent-color:var(--accent); }
</style>
