<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { Plus, ChevronRight, LoaderCircle, ThumbsUp, Trophy, Wifi, Cpu, ShieldCheck, ChartColumn, Gauge, BatteryCharging, Disc, Sun, Snowflake, RadioTower, Camera, Wrench } from '@lucide/vue'
import { useReading } from './useReading.ts'
import OfficialApp from './OfficialApp.vue'
import { useRoute, useRouter } from 'vue-router'
import { ApiError, formatTime } from './changan.ts'
import type { Query, Readings, ReadVehicle, Resource } from './readings.ts'

const props = defineProps<{ kind:Resource; mileage?:number | null; read:ReadVehicle; electric:boolean; trip?:Readings['trips'][number]; check?:Readings['inspection']; preview:boolean }>()
const emit = defineEmits<{details:[Readings['inspection']]}>()
const router = useRouter()
const pageRoute = useRoute()
const labels:Record<Resource,string> = { detail:'车辆详情', permissions:'车辆权限', location:'车辆定位', trips:'行程', trip:'行程详情', diagnosis:'车检报告',
  protocol:'车辆协议',functions:'车型功能',plans:'备车计划',plan:'计划详情',planHistory:'备车历史',planStatus:'执行状态',rankings:'里程榜',myRank:'我的排名',tracking:'轨迹记录',
  inspection:'车检信息', catalog:'检测项目', keyShares:'已分享钥匙', shareHistory:'分享历史',
  check:'检测详情', pressure:'胎压健康', balance:'车机流量', month:'月报', day:'日报', trend:'能耗趋势', maintenance:'下次保养',
  reportStatus:'报告状态', history:'维保记录', messages:'账号消息', media:'历史照片', shares:'分享授权', cities:'违章查询', violations:'违章查询' }
const cityId = ref('')
const authorization = ref('')
const tabs: Resource[] = ['day','month','trend'].includes(props.kind) ? ['month','day'] :
  ['shares','keyShares','shareHistory'].includes(props.kind) ? ['shares','keyShares','shareHistory'] : []
const current = ref(props.kind)
const data = shallowRef<Partial<Readings>>({})
const pending = ref(false)
const error = ref('')
const page = ref(1)
const report = computed(() => data.value.day ?? data.value.month)
const health = useReading(props.read,'inspection')
const catalog = useReading(props.read,'catalog')
const maintenance = useReading(props.read,'maintenance')
const balance = useReading(props.read,'balance')
const trend = useReading(props.read,'trend')
const protocol = useReading(props.read,'protocol')
const functions = useReading(props.read,'functions')
const rankings = useReading(props.read,'rankings')
const myRank = useReading(props.read,'myRank')
const reportStatus = useReading(props.read,'reportStatus')
if (props.kind === 'permissions') { void protocol.load(); void functions.load() }
if (!props.preview && ['month','day'].includes(props.kind)) { void rankings.load(); void myRank.load(); void reportStatus.load() }
if (props.kind === 'diagnosis') { void health.load(); void catalog.load() }
if (props.kind === 'history') void maintenance.load()
if (props.kind === 'messages') void balance.load()
if (['month','day'].includes(props.kind)) void trend.load()
const chart = computed(() => {
  const points = (trend.value ?? []).slice(-7).flatMap(item => {
    const value = props.electric ? item.electric : item.fuel
    return value == null ? [] : [{ date:item.date.slice(-5).replace('-','/'), value }]
  })
  const values = points.map(item => item.value)
  const floor = Math.min(...values)
  const spread = Math.max(...values) - floor
  return points.map((item,index) => ({ ...item, left: 12 + 276 * index / Math.max(1,points.length-1), top: spread ? 60 - 38*(item.value-floor)/spread : 40 }))
})
const curve = computed(() => chart.value.map((point,index,points) => {
  if (!index) return 'M'+point.left+' '+point.top
  const previous = points[index-1]
  const middle = (previous.left+point.left)/2
  return 'C'+middle+' '+previous.top+' '+middle+' '+point.top+' '+point.left+' '+point.top
}).join(' '))
const systems = [
  ['动力总成',Gauge,/动力|发动机|变速|电机/], ['电池与供电',BatteryCharging,/电池|电压|供电/],
  ['制动与底盘',Disc,/底盘|轮胎|胎压|制动|刹车/], ['车身与灯光',Sun,/车身|灯|车门|气囊/],
  ['座舱与空调',Snowflake,/座舱|空调|温控/], ['车联网',RadioTower,/通信|网络|车联网|T-Box/i],
] as const
const groups = computed(() => systems.map(([title,icon,pattern]) => {
  const results = health.value?.items?.filter(item=>pattern.test(item.title)) ?? []
  const items = results.length ? results : catalog.value?.filter(item=>pattern.test(item.title)) ?? []
  const risk = items.find(item=>item.abnormal)
  const passed = items.filter(item=>item.result==='正常' && !item.abnormal).length
  return { title, icon, count:items.length, passed, risk, detail:risk?.title || items[0]?.title || '查看检测项目' }
}))
const cycle = computed(() => {
  const target = maintenance.value?.mileage
  const start = data.value.history?.[0]?.mileage
  const remaining = maintenance.value?.remaining
  if (target == null || start == null || remaining == null || target <= start) return null
  return Math.max(0,Math.min(100,Math.round(100*(1-remaining/(target-start)))))
})
const flow = computed(() => {
  const label = balance.value?.label ?? ''
  const amount = Number.parseFloat(label)
  const total = props.preview ? 20 : Number(label.match(/\/\s*([\d.]+)\s*GB/i)?.[1])
  return Number.isFinite(amount) && total > 0 ? Math.min(100, Math.round(amount*100/total)) : null
})
const firmwareChecked = ref(false)
const showOfficial = ref(false)
const captured = ref(false)
const leaders = ref([{name:'渝A · 逸动Plus',km:2428,likes:36,liked:false},{name:'渝B · 逸动Plus',km:2186,likes:29,liked:false}])
const allRead = ref(false)
const adding = ref(false)
const serviceItem = ref('')
const cost = ref<number>()
const extra = ref<{title:string;cost:number}[]>([])
function addService() {
  if (!serviceItem.value || cost.value == null) return
  extra.value.unshift({title:serviceItem.value,cost:cost.value})
  adding.value = false
  serviceItem.value = ''
  cost.value = undefined
}
const today = new Date(Date.now()+28800000).toISOString().slice(0,10)
const selectedDate = ref('')
const latest = computed(() => data.value.inspection)
const system = computed(() => props.kind==='catalog' && systems.find(([title])=>title===pageRoute.query.system))
const checks = computed(() => {
  const items = data.value.catalog ?? data.value.check ?? data.value.pressure ?? []
  return system.value ? items.filter(item=>system.value && system.value[2].test(item.title)) : items
})
const rows = computed(() => data.value[current.value])
const usage = computed(() => data.value.trend?.map(item => ({ label:item.date, distance:item.distance, value:props.electric ? item.electric : item.fuel })) ?? [])
const scale = computed(() => Math.max(1,...usage.value.map(row => row.value ?? 0)))
const route = computed(() => {
  const points = data.value.trip?.points
  if (!points || points.length < 2) return []
  let left = 180, right = -180, top = -90, bottom = 90
  for (const p of points) {
    left = Math.min(left,p.lng)
    right = Math.max(right,p.lng)
    bottom = Math.min(bottom,p.lat)
    top = Math.max(top,p.lat)
  }
  const aspect = Math.cos(top*Math.PI/180)
  const width = (right-left)*aspect, height = top-bottom
  if (!width && !height) return []
  const zoom = Math.min(282/width,135/height)
  return points.map(p => ({ x:160+((p.lng-left)*aspect-width/2)*zoom, y:88+(top-p.lat-height/2)*zoom }))
})
let last: Query = {}, revision = 0

async function load(name: Resource, query:Query = {}) {
  const request = ++revision
  current.value = name
  selectedDate.value = query.date?.slice(0,name === 'month' ? 7 : 10) || ''
  last = name === 'violations' ? {} : query
  page.value = Number(query.page || 1)
  pending.value = true
  error.value = ''
  data.value = {}
  try {
    const result = await props.read(name,query)
    if (revision !== request) return
    data.value = { [name]: result }
    if (report.value) selectedDate.value = report.value.date.slice(0,name === 'month' ? 7 : 10)
  } catch (e) {
    if (revision === request) error.value = e instanceof ApiError ? e.message : '读取失败，请重试'
  } finally {
    if (revision === request) pending.value = false
  }
}

function selectReport() {
  const date = selectedDate.value
  void router.replace({ name:current.value, query:date ? {date:current.value === 'month' ? date+'-01' : date} : {} })
}

onMounted(() => {
  if (props.kind === 'violations' && !props.preview) return void load('cities')
  if (props.kind === 'check') {
    if (props.check?.items.length) data.value = {check:props.check.items}
    else if (props.check?.id) void load('check',{id:props.check.id})
    return
  }
  if (props.kind === 'day' || props.kind === 'month') {
    const date = pageRoute.query.date
    return void load(props.kind,typeof date === 'string' ? {date} : {})
  }
  const t = props.trip
  if (props.kind === 'trip' && !t) return
  void load(props.kind,props.kind === 'trip' && t ? { id:t.id, startTime:t.startTime, endTime:t.endTime } : {})
})
</script>

<template>
  <main class="subpage records stack gap16" :aria-label="labels[current]">
      <div v-if="tabs.length && current !== 'check'" class="pill segment row gap4">
        <button v-for="tab in tabs" :key="tab" class="chip label-md" :aria-pressed="current === tab" @click="router.replace({name:tab})">{{ tab==='month' ? (data.month?.date || '')+' 月报' : tab==='day' ? '行车日报' : labels[tab] }}</button>
      </div>
      <details v-if="!preview && (current==='day' || current==='month')" class="period">
        <summary class="body-sm muted">{{ selectedDate || '最近一期' }} · 选择报告日期</summary>
        <small>用车报告：{{ reportStatus.pending ? '查询中' : reportStatus.error || (reportStatus.value?.enabled == null ? '未返回状态' : reportStatus.value.enabled ? '已开启' : '已关闭') }}</small>
        <div class="between gap8">
        <input :key="current" v-model="selectedDate" :type="current === 'day' ? 'date' : 'month'" :max="today.slice(0,current === 'day' ? 10 : 7)" aria-label="报告日期" @change="selectReport" />
        <button class="accent label-md" :disabled="pending" @click="pageRoute.query.date ? router.replace({name:current}) : load(current)">查最近一期</button>
        </div>
      </details>
      <div v-if="current === 'keyShares'" class="between gap12">
        <span class="body-sm muted">{{ preview ? '演示数据' : '仅显示云端授权中标明的钥匙，未接入蓝牙钥匙原生记录。' }}</span>
        <button class="accent label-md refresh" :disabled="pending" @click="load('keyShares')">刷新</button>
      </div>
      <template v-if="kind==='messages'">
        <section class="glass panel row gap16">
          <div class="meter" :style="{'--value':(flow ?? 0)+'%'}"><b>{{ flow == null ? '--' : flow+'%' }}</b><small>剩余</small></div>
          <div class="stack gap8 grow">
            <div class="between"><RouterLink to="/records/balance"><h2 class="row gap4"><Wifi :size="17" />4G 车机流量<ChevronRight :size="14" /></h2></RouterLink><button class="white chip label-sm" @click="showOfficial=!showOfficial">充值</button></div>
            <div class="between gap4"><b class="mono-md">{{ preview && balance.value ? parseFloat(balance.value.label)+' / 20 GB' : balance.value?.label || '--' }}</b><small>{{ balance.error || (balance.value?.expires ? '至 '+balance.value.expires : '') }}</small></div>
            <div class="range"><div :style="{width:(flow ?? 0)+'%'}" /></div>
          </div>
        </section>
        <section v-if="showOfficial" class="glass card stack gap8"><h2>在长安汽车 App 查看流量充值服务</h2><OfficialApp /></section>
        <section class="glass card row gap12"><Cpu :size="20" /><div class="grow stack gap4"><h2>车机与 T-Box 固件</h2><small>{{ preview?'INCALL 3.2.8 · T-Box v4.12（模拟）':firmwareChecked?'暂未接入固件检查':'暂无版本信息' }}</small></div><button class="pill chip label-sm" @click="firmwareChecked=true">{{ firmwareChecked && preview?'模拟 · 最新':'检查' }}</button></section>
        <RouterLink v-if="!preview" class="glass card between" to="/records/media"><h2 class="row gap4"><Camera :size="17" />云端历史照片</h2><ChevronRight :size="14" /></RouterLink>
        <section v-else class="glass card stack gap8">
          <div class="between"><RouterLink to="/records/media"><h2 class="row gap4"><Camera :size="17" />远程拍照与全景图库<ChevronRight :size="14" /></h2></RouterLink><button class="pill chip label-sm" @click="captured=true">模拟抓拍</button></div>
          <RouterLink class="grid2 gap8 photos" to="/records/media">
            <div v-for="[image,label] in [['panorama',captured?'刚刚抓拍 · 模拟':'车辆全景 · 示意'],['interior-pano','座舱全景 · 示意']]" :key="image"><img :src="'/eado/'+image+'.jpg'" alt="示意图" /><span class="pill chip label-sm">{{ label }}</span></div>
          </RouterLink>
        </section>
        <div class="between"><h2>消息通知</h2><button v-if="data.messages?.length" class="pill chip label-sm" :disabled="allRead" @click="allRead=true">{{ allRead?'0 条未读':data.messages.length+' 条未读 · 全部已读' }}</button></div>
      </template>
      <template v-if="kind==='history'">
        <section class="glass panel stack gap8">
          <RouterLink class="between" to="/records/maintenance"><h2 class="row gap4"><Wrench class="amber" :size="16" />下次保养建议</h2><small>目标 {{ maintenance.value?.mileage?.toLocaleString() ?? '--' }} km <ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
          <div class="pill inset stack gap8">
            <div class="between gap4"><b class="title">还剩 {{ maintenance.value?.remaining?.toLocaleString() ?? '--' }} km</b><small class="amber">{{ cycle == null ? '' : '周期已达 '+cycle+'%' }}</small></div>
            <div class="range"><div style="background:var(--amber)" :style="{width:(cycle ?? 0)+'%'}" /></div>
            <div class="between"><small>{{ maintenance.error || maintenance.value?.date || '暂无建议日期' }}</small><small>当前 {{ mileage?.toLocaleString() ?? '--' }} km</small></div>
          </div>
          <div v-if="preview" class="row gap4"><small v-for="tag in ['全合成机油','机油滤芯','空调滤芯检查']" :key="tag" class="pill chip">{{ tag }}</small></div>
          <button class="primary" @click="showOfficial=!showOfficial">预约 4S 店维保工位</button>
          <template v-if="showOfficial"><small>请在长安汽车 App 选择门店和预约时间</small><OfficialApp /></template>
          <button class="row gap4 label-md add-service" @click="adding=!adding"><Plus v-if="!adding" :size="15" />{{ adding?'取消':'添加维保记录' }}</button>
        </section>
        <form v-if="adding" class="glass card stack gap8" @submit.prevent="addService">
          <input v-model.trim="serviceItem" placeholder="维保项目" required maxlength="40" />
          <input v-model.number="cost" placeholder="费用（元）" type="number" min="0" step="0.01" required />
          <button class="primary">保存模拟记录</button>
        </form>
        <div v-for="(item,index) in extra" :key="index" class="glass card between"><span class="stack title">{{ item.title }}<small>{{ today }} · 自定义记录</small></span><b class="mono-md">¥{{ item.cost }}</b></div>
      </template>
      <template v-if="kind==='diagnosis'">
        <section class="glass panel row gap12">
          <RouterLink to="/records/inspection" class="meter health" :style="{'--value':(health.value?.score ?? 0)+'%'}"><b>{{ health.value?.score ?? '--' }}</b><small>健康分</small></RouterLink>
          <div class="stack gap8 grow">
            <div class="between gap4"><span class="pill chip label-sm">{{ health.value?.abnormal ? '有风险项' : health.value?.status || '车检报告' }}</span><small>{{ health.value?.date }}</small></div>
            <small>{{ health.error || ('正常 '+(health.value?.normal ?? '--')+' 项 · 风险 '+(health.value?.abnormal ?? '--')+' 项') }}</small>
            <div class="row gap4"><i v-for="group in groups" :key="group.title" class="strip" :class="{pass:group.passed,risk:group.risk}" /></div>
          </div>
        </section>
        <div class="between"><h2>检测项目详情</h2><RouterLink class="body-sm muted" to="/records/catalog">6 大系统 · 查看全部<ChevronRight class="inline-arrow" :size="14" /></RouterLink></div>
        <div class="grid2 gap8">
          <RouterLink v-for="group in groups" :key="group.title" class="glass card stack gap4" :to="{name:'catalog',query:{system:group.title}}">
            <div class="between"><component :is="group.icon" :size="20" /><small>{{ group.count ? group.passed+'/'+group.count : '--' }}</small></div>
            <b class="label-lg">{{ group.title }}</b><small class="ellipsis">{{ group.detail }}</small>
            <i class="strip" :class="{pass:group.passed,risk:group.risk}" />
          </RouterLink>
        </div>
        <div class="between"><h2>历史车检报告</h2><RouterLink class="pill chip label-sm" to="/scan">3D 模拟扫描</RouterLink></div>
      </template>
      <section v-if="current==='permissions'" class="glass panel stack gap12">
        <div class="between"><h2>车型功能</h2><button class="pill chip label-sm" :disabled="functions.pending || protocol.pending" @click="functions.load(); protocol.load(); load('permissions')">刷新</button></div>
        <small>车控协议：{{ protocol.pending ? '查询中' : protocol.value || protocol.error || '未知' }}</small>
        <div v-if="functions.value?.length" class="grid2 gap8"><span v-for="name in functions.value" :key="name" class="pill chip label-md">{{ name }}</span></div>
        <small v-else>{{ functions.pending ? '正在查询车辆配置' : functions.error || '未返回可识别的配置' }}</small>
        <small>车辆配置不代表当前账号已获授权。</small>
      </section>
      <h2 v-if="current==='permissions'">账号权限</h2>
      <div v-if="pending" class="empty"><LoaderCircle class="spin" :size="22" />正在查询…</div>
      <div v-else-if="error" role="alert" class="empty">
        {{ error }}<button v-if="current!=='violations'" class="pill chip accent label-md" @click="load(current,last)">重试</button>
      </div>
      <div v-else-if="data.keyShares && !data.keyShares.length" class="empty">云端未返回可识别的钥匙分享记录</div>
      <div v-else-if="data.permissions && !data.permissions.length" class="empty">未返回权限明细，无法判断可用的车控功能</div>
      <div v-else-if="Array.isArray(rows) && !rows.length" class="empty">{{ `暂无${labels[current]}数据` }}</div>
      <form v-else-if="data.cities" class="glass panel stack gap12" autocomplete="off" @submit.prevent="load('violations',{cityId,authorization}); authorization = ''">
        <label class="stack gap8 body-md">查询城市<select v-model="cityId" required><option value="" disabled>请选择</option><option v-for="city in data.cities" :key="city.id" :value="city.id">{{ city.name }}</option></select></label>
        <label class="stack gap8 body-md">车主专项授权码<input v-model.trim="authorization" type="password" autocomplete="off" maxlength="512" required placeholder="仅限违章查询授权码" /></label>
        <small>请勿填写登录验证码或车控 PIN。授权码仅用于本次查询。</small>
        <button class="primary" :disabled="!cityId || !authorization">查询违章</button>
      </form>
      <div v-else-if="data.trip && trip" class="glass card stack gap12">
        <div class="between gap8"><span class="label-md">{{ data.trip.from || trip.from || '起点未知' }}</span><ChevronRight :size="16" /><span class="label-md">{{ data.trip.to || trip.to || '终点未知' }}</span></div>
        <svg v-if="route.length" viewBox="0 0 320 176" class="route" aria-label="行程轨迹" role="img">
          <polyline :points="route.map(p => `${p.x},${p.y}`).join(' ')" fill="none" stroke="var(--accent)" stroke-width="3" stroke-linejoin="round" />
          <circle v-for="i in [0,route.length-1]" :key="i" :cx="route[i].x" :cy="route[i].y" r="5" stroke="white" stroke-width="2" :fill="i ? '#fbbf24' : 'var(--accent)'" />
        </svg>
        <span class="muted body-sm">{{ route.length ? '轨迹示意 · 黄色为终点' : '本次行程没有可绘制的轨迹点' }}</span>
        <div class="detail-line">出发<strong>{{ formatTime(data.trip.startTime || trip.startTime) || '--' }}</strong></div>
        <div class="detail-line">到达<strong>{{ formatTime(data.trip.endTime || trip.endTime) || '--' }}</strong></div>
        <div class="detail-line">行驶里程<strong>{{ data.trip.distance ?? trip.distance ?? '--' }} km</strong></div>
        <div class="detail-line">用时<strong>{{ data.trip.minutes ?? trip.minutes ?? '--' }} min</strong></div>
      </div>
      <div v-else-if="report" class="glass card stack gap12">
        <div class="between"><h2 class="row gap4"><ChartColumn :size="18" />{{ current==='day'?'当日行车总览':'本月用车总览' }}</h2><small class="pill chip">{{ report.date }}{{ report.count != null ? ' · '+report.count+' 段':'' }}</small></div>
        <div class="grid3 gap8 overview">
          <span class="pill inset">行驶里程<b>{{ report.distance?.toLocaleString() ?? '--' }} <small>km</small></b></span>
          <span class="pill inset">平均{{ electric?'电耗':'油耗' }}<b>{{ (electric?report.electric:report.fuel) ?? '--' }} <small>{{ electric?'kWh':'L' }}</small></b></span>
          <span class="pill inset">累计时长<b>{{ report.minutes==null?'--':(report.minutes/60).toFixed(1) }} <small>h</small></b></span>
        </div>
        <RouterLink to="/records/trend" class="stack gap4">
          <div class="between label-md">百公里{{ electric?'电耗':'油耗' }}趋势 <small>近期趋势<ChevronRight class="inline-arrow" :size="14" /></small></div>
          <div v-if="chart.length" class="chart pill inset">
            <svg viewBox="0 0 300 90" role="img" aria-label="近期百公里能耗曲线">
              <defs><linearGradient id="energy" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".24"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
              <path d="M0 18H300M0 40H300M0 62H300" stroke="var(--line)" stroke-dasharray="3 3" />
              <path :d="curve+' L'+chart[chart.length-1].left+' 76 L12 76Z'" fill="url(#energy)" />
              <path :d="curve" fill="none" stroke="currentColor" stroke-width="2" />
              <g v-for="(point,index) in chart" :key="index">
                <circle :cx="point.left" :cy="point.top" r="3" fill="var(--accent)" stroke="var(--raised)" />
                <text :x="point.left" :y="point.top-7">{{ point.value }}</text>
                <text v-if="index%2===0" :x="point.left" y="88" class="date">{{ point.date }}</text>
              </g>
            </svg>
          </div>
          <small v-else>{{ trend.pending?'正在读取趋势…':trend.error || '暂无能耗记录' }}</small>
        </RouterLink>
        <div v-if="report.night != null" class="detail-line">夜间驾驶占比<strong>{{ report.night }}%</strong></div>
        <div v-if="report.fatigue != null" class="detail-line">疲劳驾驶占比<strong>{{ report.fatigue }}%</strong></div>
        <div v-if="report.carbon != null" class="detail-line">碳减排<strong>{{ report.carbon }} kg</strong></div>
        <div v-if="report.earliest" class="detail-line">最早出行<strong>{{ report.earliest }}</strong></div>
      </div>
      <div v-else-if="data.trend" class="glass card stack gap12">
        <small>{{ electric ? '电耗 · kWh/100km' : '油耗 · L/100km' }}</small>
        <div v-for="(row,i) in usage" :key="i" class="row gap12 body-sm">
          <span class="muted stack">{{ row.label || '--' }}<small v-if="row.distance != null">{{ row.distance }} km</small></span><div class="range"><div :style="{width:`${100*(row.value ?? 0)/scale}%`}" /></div><b class="mono-sm">{{ row.value ?? '--' }}</b>
        </div>
      </div>
      <div v-else-if="latest" class="glass panel stack gap12">
        <div class="pill inset between">
          <span class="stack gap4"><b :class="latest.abnormal ? 'amber' : 'accent'">{{ latest.status || latest.title || '最近一次车检' }}</b><small>{{ latest.date || '检测时间未知' }}</small></span>
          <div class="meter health" :style="{'--value':(latest.score ?? 0)+'%'}"><b>{{ latest.score ?? '--' }}</b><small>健康分</small></div>
        </div>
        <div class="detail-line">正常项<strong>{{ latest.normal ?? '--' }} 项</strong></div>
        <div class="detail-line">风险项<strong :class="{amber:latest.abnormal}">{{ latest.abnormal ?? '--' }} 项</strong></div>
        <button v-if="latest.id || latest.items.length" class="pill chip label-md" @click="emit('details',latest)">查看检测详情<ChevronRight class="inline-arrow" :size="14" /></button>
      </div>
      <div v-else-if="data.diagnosis" class="glass panel stack gap8">
        <button v-for="(row,i) in data.diagnosis" :key="i" class="pill inset between gap8" :disabled="!row.id && !row.items.length" @click="emit('details',row)">
          <i class="dot" :class="row.abnormal?'amber':'ok'"/><span class="stack gap4 grow"><b class="label-md">{{ row.date?.slice(0,10) }} {{ row.title || '检测记录' }}</b><small>正常 {{ row.normal ?? '--' }} 项 · 风险 {{ row.abnormal ?? '--' }} 项</small></span>
          <b v-if="row.score != null" class="mono-md">{{ row.score }} 分</b><ChevronRight v-if="row.id || row.items.length" :size="14" />
        </button>
      </div>
      <div v-else-if="checks.length || system" class="glass card stack gap8">
        <div v-if="system" class="between"><h2>{{ system[0] }}</h2><RouterLink class="pill chip label-sm" to="/records/catalog" replace>全部项目</RouterLink></div>
        <small v-if="!checks.length">当前报告暂无此系统的明细</small>
        <div v-for="(item,i) in checks" :key="i" class="pill inset between gap12 label-md"><span>{{ item.title }}</span><strong v-if="current !== 'catalog' || item.result" :class="item.abnormal ? 'amber' : 'muted'">{{ item.result || '--' }}</strong></div>
      </div>
      <div v-else-if="data.detail" class="glass panel">
        <div class="detail-line">车辆名称<strong>{{ data.detail.name || '--' }}</strong></div>
        <div class="detail-line">配置<strong>{{ data.detail.trim || '--' }}</strong></div>
        <div class="detail-line">车身颜色<strong>{{ data.detail.color || '--' }}</strong></div>
        <div class="detail-line">VIN 尾号<strong>{{ data.detail.vinSuffix || '--' }}</strong></div>
        <div class="detail-line">通信协议<strong>{{ data.detail.version || '--' }}</strong></div>
      </div>
      <div v-else-if="data.balance" class="glass panel stack gap12"><h2 class="row gap8"><Wifi :size="18" />4G 车机流量</h2><b class="display">{{ data.balance.label }}</b><small>到期时间 {{ data.balance.expires || '--' }}</small></div>
      <div v-else-if="data.maintenance" class="glass panel stack gap8">
        <h2 class="row gap4"><Wrench class="amber" :size="17" />下次保养建议</h2>
        <div class="detail-line">剩余里程<strong>{{ data.maintenance.remaining ?? '--' }} km</strong></div>
        <div class="detail-line">建议保养里程<strong>{{ data.maintenance.mileage ?? '--' }} km</strong></div>
        <div class="detail-line">建议日期<strong>{{ data.maintenance.date || '--' }}</strong></div>
      </div>
      <div v-else class="stack gap12">
        <section v-if="data.history?.length" class="glass card stack gap12">
          <h2 class="between">历史维保时间轴<small>共 {{ data.history.length }} 条</small></h2>
          <article v-for="(item,index) in data.history" :key="index" class="timeline stack gap4">
            <b class="title">{{ item.title || '维保记录' }}</b><small>{{ item.date }} · {{ item.mileage ?? '--' }} km</small><small>{{ item.shop }}</small>
          </article>
        </section>
        <section v-if="data.messages" class="glass card stack gap8">
          <div v-for="(item,index) in data.messages" :key="index" class="pill inset row gap8"><i class="dot" :class="allRead?'muted':'ok'" /><div class="stack gap4 grow"><b class="label-md">{{ item.title }}</b><small>{{ item.body }}</small></div><small class="mono-sm">{{ item.date?.slice(0,16) }}</small></div>
        </section>
        <div v-for="(item,i) in data.media" :key="i" class="glass card stack gap8"><b>{{ item.title || '历史照片' }}</b><small>{{ item.date }}</small><img v-if="item.image" loading="lazy" referrerpolicy="no-referrer" :src="item.image" alt="车辆历史照片" /><small v-else>暂无可预览图片</small></div>
        <div v-for="(item,i) in data.shares || data.keyShares || data.shareHistory" :key="i" class="glass card stack gap8">
          <div class="between gap8"><b>{{ item.label }}</b><span class="label-md accent">{{ item.incoming ? '分享给我的' : '我分享的' }}</span></div>
          <span class="body-md">{{ item.scope || (item.digital ? '数字钥匙' : '权限未提供') }}</span>
          <small v-if="item.start">开始时间 {{ item.start }}</small><small v-if="item.expires">到期时间 {{ item.expires }}</small>
          <small v-if="item.status">{{ item.status }}</small>
        </div>
        <div v-for="(item,i) in data.permissions" :key="i" class="row gap8 body-md"><i class="dot accent" />{{ item }}</div>
        <div v-for="(item,i) in data.violations" :key="i" class="glass card stack gap4"><b>{{ item.title }}</b><small>{{ item.date }} · {{ item.place }}</small></div>
      </div>
      <button v-if="current==='violations' && !preview && !pending" class="pill chip label-md" @click="load('cities')">重新选择城市</button>
      <RouterLink v-if="kind==='history'" class="glass card between" to="/records/violations"><span class="row gap8 title"><ShieldCheck class="ok" :size="20" />{{ preview?'暂无未处理违章':'违章查询' }}</span><small>查询<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
      <template v-if="kind==='day' || kind==='month'">
        <section v-if="report" class="glass card row gap16">
          <div class="meter" :style="{'--value':(report.score ?? 0)+'%'}"><b>{{ report.score ?? '--' }}</b><small>驾驶分</small></div>
          <div class="grow stack gap8">
            <h2 class="between">驾驶平稳度<small v-if="report.maxScore != null">最高 {{ report.maxScore }} 分</small></h2>
            <div v-for="(count,label) in {'急加速':report.accelerations,'急刹车':report.brakes}" :key="label" class="between gap8 body-sm">
              {{ label }}<div class="range grow"><div :style="{width:Math.min(100,(count ?? 0)*10)+'%', background:label==='急加速'?'var(--amber)':'var(--accent)'}" /></div><b>{{ count ?? '--' }} 次</b>
            </div>
          </div>
        </section>
        <section class="glass card stack gap8">
          <template v-if="!preview">
            <div class="between"><h2 class="row gap4"><Trophy class="amber" :size="17" />里程排行</h2><button class="chip pill label-sm" :disabled="rankings.pending || myRank.pending" @click="rankings.load(); myRank.load()">刷新</button></div>
            <small>{{ myRank.pending ? '正在查询我的排名' : myRank.error || ('我的排名：'+(myRank.value?.rank ?? '--')+' · '+(myRank.value?.km ?? '--')+' km') }}</small>
            <small v-if="!rankings.value?.length">{{ rankings.pending ? '正在查询' : rankings.error || '暂无里程排行' }}</small>
            <div v-for="(entry,index) in rankings.value" :key="index" class="pill inset between label-md"><span class="rank">{{ entry.rank ?? index+1 }}</span><b>{{ entry.km }} km</b></div>
          </template>
          <template v-else>
          <div class="between"><h2 class="row gap4"><Trophy class="amber" :size="17" />同城里程榜</h2><small>模拟月榜</small></div>
            <div v-for="(leader,index) in leaders" :key="index" class="pill inset stack gap8">
              <div class="between label-sm gap4"><span class="rank">{{ index+1 }}</span><span class="grow ellipsis">{{ leader.name }}</span><b class="mono-sm">{{ leader.km.toLocaleString() }} km</b><button class="pill chip row gap4" :aria-pressed="leader.liked" @click="leader.liked=!leader.liked"><ThumbsUp :size="13" :fill="leader.liked?'currentColor':'none'" />{{ leader.likes+Number(leader.liked) }}</button></div>
              <div class="range"><div :style="{width:leader.km/leaders[0].km*100+'%'}" /></div>
            </div>
          </template>
        </section>
      </template>
      <div v-if="['messages','history'].includes(current) && !pending && !error && Array.isArray(rows) && (page > 1 || rows.length >= 20)" class="between label-md">
        <button :disabled="page === 1" @click="load(current,{page:String(page-1)})">上一页</button><span>{{ page }}</span>
        <button :disabled="rows.length < 20" @click="load(current,{page:String(page+1)})">下一页</button>
      </div>
  </main>
</template>

<style scoped>
.records { font-family: 'Noto Sans SC',sans-serif; }
.records > .segment { position: sticky; top: calc(var(--top) + 72px); z-index: 1; }
.records > .segment .chip { padding-inline: 6px; }
.segment button, .row > .range { flex: 1; }
.segment button { padding-block: 4px; }
.period summary { text-align:right; cursor:pointer; }
.records .empty { min-height:80px; font-size:13px; border:1px solid var(--line); border-radius:16px; background:var(--shade); }
.records .primary { height:36px; font-size:14px; }
.records .chip { padding-inline:8px; }
.grow { flex:1; min-width:0; }
.inset { padding:10px; border-radius:12px; text-align:left; }
.ellipsis { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.meter { width:72px; aspect-ratio:1; position:relative; display:grid; align-content:center; text-align:center; flex:none; font:700 20px/24px 'Space Mono',monospace; }
.meter::before { content:''; position:absolute; inset:0; border-radius:50%; background:conic-gradient(var(--accent) var(--value),var(--line) 0); mask:radial-gradient(farthest-side,transparent 81%,#000 83%); }
.meter.health { width:84px; --accent:var(--ok); font-size:26px; line-height:32px; }
.strip { height:4px; border-radius:4px; background:var(--line); margin-top:3px; }
.row .strip { flex:1; height:6px; }
.strip.pass { background:var(--ok); }
.strip.risk { background:var(--amber); }
.rank { display:grid; place-items:center; font-weight:600; width:24px; height:24px; border-radius:50%; background:var(--line); }
.inset:nth-child(2) .rank { background:var(--text); color:var(--bg); }
.period input { width: 62%; margin: 0; }
.refresh { flex: none; min-height: 36px; }
.card, .back { text-align: left; }
.route { width:100%; border-radius:16px; background:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px),var(--map); background-size:22px 22px; }
.photos div { position:relative; }
.photos img { width:100%; height:104px; object-fit:cover; }
.photos span { position:absolute; bottom:6px; left:6px; }
.timeline { margin-left:6px; padding-left:16px; border-left:1px solid var(--line); position:relative; }
.timeline::before { content:''; position:absolute; top:5px; left:-5px; width:10px; height:10px; border-radius:50%; background:var(--accent); }
.overview span { padding:10px 8px; font-size:12px; color:var(--muted); }
.overview b { display:block; color:var(--text); font:700 clamp(13px,4vw,16px)/30px 'Space Mono',monospace; }
.overview span::after { display:block; content:''; height:4px; border-radius:4px; background:var(--text); }
.overview span:nth-child(2)::after { background:var(--ok); }
.overview span:nth-child(3)::after { background:var(--amber); }
.chart svg { width:100%; overflow:visible; }
.chart text { text-anchor:middle; fill:currentColor; font:10px 'Space Mono',monospace; }
.chart .date { fill:var(--muted); }
.add-service { justify-content:center; }
.inset.row > small { max-width:78px; text-align:right; }
.records .detail-line { min-height:40px; }
.records .row.gap4 { flex-wrap:wrap; }
.records .strip { min-width:0; }
@media(max-width:359px) {
  .records .meter { width:62px; font-size:17px; }
  .records .chip { padding-inline:5px; }
  .overview span { padding:6px; }
  .records .row.gap16 { gap:8px; }
}
img { border-radius: 12px; }
select, input { display: block; width: 100%; margin-top: 6px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); color: var(--text); }
button:disabled { opacity: .6; }
</style>
