<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { Plus, ChevronRight, LoaderCircle, ThumbsUp, Trophy, Wifi, Cpu, ShieldCheck, Activity, Wrench } from '@lucide/vue'
import { useReading } from './useReading.ts'
import { useRoute, useRouter } from 'vue-router'
import { ApiError, formatTime } from './changan.ts'
import type { Query, Readings, ReadVehicle, Resource } from './readings.ts'

const props = defineProps<{ kind:Resource; read:ReadVehicle; electric:boolean; trip?:Readings['trips'][number]; check?:Readings['inspection']; preview:boolean }>()
const emit = defineEmits<{details:[Readings['inspection']]}>()
const router = useRouter()
const pageRoute = useRoute()
const labels:Record<Resource,string> = { detail:'车辆详情', permissions:'车辆权限', location:'车辆定位', trips:'行程', trip:'行程详情', diagnosis:'车检报告',
  inspection:'车检信息', catalog:'检测项目', keyShares:'已分享钥匙', shareHistory:'分享历史',
  check:'检测详情', pressure:'胎压健康', balance:'车机流量', month:'月报', day:'日报', trend:'能耗趋势', maintenance:'下次保养',
  history:'维保记录', messages:'账号消息', media:'历史照片', shares:'分享授权', cities:'违章查询', violations:'违章查询' }
const cityId = ref('')
const authorization = ref('')
const tabs: Resource[] = ['day','month','trend'].includes(props.kind) ? ['day','month','trend'] :
  ['inspection','diagnosis','catalog'].includes(props.kind) ? ['inspection','diagnosis','catalog'] :
  ['shares','keyShares','shareHistory'].includes(props.kind) ? ['shares','keyShares','shareHistory'] :
  ['maintenance','history'].includes(props.kind) ? ['maintenance','history'] : []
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
if (props.kind === 'diagnosis') { void health.load(); void catalog.load() }
if (props.kind === 'history') void maintenance.load()
if (props.kind === 'messages') void balance.load()
if (['month','day'].includes(props.kind)) void trend.load()
const chart = computed(() => trend.value?.slice(-7).map(item => ({date:item.date.slice(-5), value:props.electric ? item.electric : item.fuel})) ?? [])
const peak = computed(() => Math.max(1,...chart.value.map(item=>item.value ?? 0)))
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
const checks = computed(() => data.value.catalog ?? data.value.check ?? data.value.pressure ?? [])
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
        <button v-for="tab in tabs" :key="tab" class="chip label-md" :aria-pressed="current === tab" @click="router.replace({name:tab})">{{ labels[tab] }}</button>
      </div>
      <div v-if="!preview && (current === 'day' || current === 'month')" class="between gap12 period">
        <input :key="current" v-model="selectedDate" :type="current === 'day' ? 'date' : 'month'" :max="today.slice(0,current === 'day' ? 10 : 7)" aria-label="报告日期" @change="selectReport" />
        <button class="accent label-md" :disabled="pending" @click="pageRoute.query.date ? router.replace({name:current}) : load(current)">查最近一期</button>
      </div>
      <div v-if="current === 'keyShares'" class="between gap12">
        <span class="body-sm muted">{{ preview ? '演示数据' : '仅显示云端授权中标明的钥匙，未接入蓝牙钥匙原生记录。' }}</span>
        <button class="accent label-md refresh" :disabled="pending" @click="load('keyShares')">刷新</button>
      </div>
      <template v-if="kind==='messages'">
        <RouterLink class="glass panel stack gap12" to="/records/balance">
          <h2 class="row gap8"><Wifi :size="18" />车机流量</h2>
          <div class="between"><b class="display">{{ balance.value?.label || '--' }}</b><small>套餐详情<ChevronRight class="inline-arrow" :size="14" /></small></div>
          <div v-if="preview && balance.value" class="range"><div :style="{width:Math.min(100,parseFloat(balance.value.label)*5)+'%'}" /></div>
          <small>{{ balance.error || ('到期时间 '+(balance.value?.expires || '--')) }}</small>
        </RouterLink>
        <section class="glass card between"><span class="row gap8 title"><Cpu :size="18" />OTA 系统升级</span><small>{{ preview?'模拟 · 已是最新版本':'暂无版本信息' }}</small></section>
        <RouterLink class="glass card stack gap8" to="/records/media">
          <h2 class="between">历史照片 <small>查看全部<ChevronRight class="inline-arrow" :size="14" /></small></h2>
          <div class="grid2 gap8 photos">
            <div v-for="[image,label] in [['panorama','车辆全景'],['interior-pano','座舱全景']]" :key="image"><img :src="'/eado/'+image+'.jpg'" alt="示意图" /><span class="pill chip label-sm">{{ label }}{{ preview?'':' · 示意' }}</span></div>
          </div>
        </RouterLink>
        <div class="between"><h2>消息通知</h2><button v-if="data.messages?.length" class="pill chip label-sm" :disabled="allRead" @click="allRead=true">{{ allRead?'0 条未读':data.messages.length+' 条未读 · 全部已读' }}</button></div>
      </template>
      <template v-if="kind==='history'">
        <RouterLink class="glass panel stack gap8" to="/records/maintenance">
          <h2 class="row gap8"><Wrench :size="17" />下次保养</h2>
          <div class="between"><b class="display">{{ maintenance.value?.remaining?.toLocaleString() ?? '--' }} <small>km</small></b><small>保养详情<ChevronRight class="inline-arrow" :size="14" /></small></div>
          <small>{{ maintenance.error || ('建议日期 '+(maintenance.value?.date || '--')) }}</small>
        </RouterLink>
        <div class="between"><h2>维保记录</h2><button class="pill chip label-md row gap4" @click="adding=!adding"><Plus v-if="!adding" :size="14" />{{ adding?'取消':'新增记录' }}</button></div>
        <form v-if="adding" class="glass card stack gap8" @submit.prevent="addService">
          <input v-model.trim="serviceItem" placeholder="维保项目" required maxlength="40" />
          <input v-model.number="cost" placeholder="费用（元）" type="number" min="0" step="0.01" required />
          <button class="primary">保存模拟记录</button>
        </form>
        <div v-for="(item,index) in extra" :key="index" class="glass card between"><span class="stack title">{{ item.title }}<small>{{ today }} · 自定义记录</small></span><b class="mono-md">¥{{ item.cost }}</b></div>
      </template>
      <template v-if="kind==='diagnosis'">
        <section class="glass panel stack gap12">
          <div class="between"><h2>整车健康评分</h2><small>{{ health.value?.date || health.error }}</small></div>
          <div class="between"><b class="display">{{ health.value?.score ?? '--' }} <small>分</small></b><span class="label-md">正常 {{ health.value?.normal ?? '--' }} 项 · 风险 {{ health.value?.abnormal ?? '--' }} 项</span></div>
          <RouterLink class="primary" to="/scan">立即体检 · 3D 模拟扫描</RouterLink>
        </section>
        <div class="between"><h2>检测项目</h2><RouterLink class="label-sm" to="/records/catalog">查看全部<ChevronRight class="inline-arrow" :size="14" /></RouterLink></div>
        <div class="grid2 gap8">
          <RouterLink v-for="(item,index) in catalog.value?.slice(0,6)" :key="index" class="glass card stack gap8 label-md" to="/records/catalog">
            <Activity :size="18" />{{ item.title }}<small>{{ item.result || '查看检测项目' }}<ChevronRight v-if="!item.result" class="inline-arrow" :size="14" /></small>
          </RouterLink>
        </div>
        <h2>历史车检报告</h2>
      </template>
      <div v-if="pending" class="empty"><LoaderCircle class="spin" :size="22" />正在查询…</div>
      <div v-else-if="error" role="alert" class="empty">
        {{ error }}<button v-if="current!=='violations'" class="pill chip accent label-md" @click="load(current,last)">重试</button>
      </div>
      <div v-else-if="data.keyShares && !data.keyShares.length" class="empty">云端未返回可识别的钥匙分享记录</div>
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
      <div v-else-if="report" class="glass card stack gap8">
        <div class="between"><h2>{{ current==='day'?'当日行车总览':'本月用车总览' }}</h2><small>{{ report.date }} · {{ report.count ?? '--' }} 段行程</small></div>
        <div class="grid3 overview">
          <span>行驶里程<b>{{ report.distance?.toLocaleString() ?? '--' }}</b>km</span>
          <span>百公里{{ electric?'电耗':'油耗' }}<b>{{ (electric?report.electric:report.fuel) ?? '--' }}</b>{{ electric?'kWh':'L' }}</span>
          <span>行驶时间<b>{{ report.minutes==null?'--':(report.minutes/60).toFixed(1) }}</b>h</span>
        </div>
        <div v-if="report.score != null" class="detail-line">{{ current === 'day' ? '驾驶评分' : '平均驾驶评分' }}<strong class="accent">{{ report.score }} 分</strong></div>
        <div v-if="report.maxScore != null" class="detail-line">最高驾驶评分<strong>{{ report.maxScore }} 分</strong></div>
        <div v-if="report.night != null" class="detail-line">夜间驾驶占比<strong>{{ report.night }}%</strong></div>
        <div v-if="report.fatigue != null" class="detail-line">疲劳驾驶占比<strong>{{ report.fatigue }}%</strong></div>
        <div v-if="report.accelerations != null || report.brakes != null" class="detail-line">急加速 / 急减速<strong>{{ report.accelerations ?? '--' }} / {{ report.brakes ?? '--' }} 次</strong></div>
        <div v-if="report.carbon != null" class="detail-line">碳减排<strong>{{ report.carbon }} kg</strong></div>
        <div v-if="report.earliest" class="detail-line">最早出行<strong>{{ report.earliest }}</strong></div>
      </div>
      <div v-else-if="data.trend" class="glass card stack gap12">
        <small>{{ electric ? '电耗 · kWh/100km' : '油耗 · L/100km' }}</small>
        <div v-for="(row,i) in usage" :key="i" class="row gap12 body-sm">
          <span class="muted stack">{{ row.label || '--' }}<small v-if="row.distance != null">{{ row.distance }} km</small></span><div class="range"><div :style="{width:`${100*(row.value ?? 0)/scale}%`}" /></div><b class="mono-sm">{{ row.value ?? '--' }}</b>
        </div>
      </div>
      <div v-else-if="latest" class="stack gap12">
        <div class="glass card between">
          <span class="stack gap4"><b :class="latest.abnormal ? 'amber' : 'accent'">{{ latest.status || latest.title || '最近一次车检' }}</b><small>{{ latest.date || '检测时间未知' }}</small></span>
          <strong class="display">{{ latest.score ?? '--' }} <small>分</small></strong>
        </div>
        <div class="detail-line">正常项<strong>{{ latest.normal ?? '--' }} 项</strong></div>
        <div class="detail-line">风险项<strong :class="{amber:latest.abnormal}">{{ latest.abnormal ?? '--' }} 项</strong></div>
        <button v-if="latest.id || latest.items.length" class="pill chip label-md" @click="emit('details',latest)">查看检测详情<ChevronRight class="inline-arrow" :size="14" /></button>
      </div>
      <div v-else-if="data.diagnosis" class="stack gap8">
        <button v-for="(row,i) in data.diagnosis" :key="i" class="glass card between gap8" :disabled="!row.id && !row.items.length" @click="emit('details',row)">
          <span class="stack gap4"><b>{{ row.title || '检测记录' }}{{ row.score == null ? '' : ` · ${row.score} 分` }}</b><small>{{ row.date || '--' }}</small></span>
          <span class="label-md" :class="row.abnormal ? 'amber' : 'muted'">正常 {{ row.normal ?? '--' }} · 风险 {{ row.abnormal ?? '--' }} <ChevronRight v-if="row.id || row.items.length" class="inline-arrow" :size="14" /></span>
        </button>
      </div>
      <div v-else-if="checks.length" class="glass card">
        <div v-for="(item,i) in checks" :key="i" class="detail-line gap12"><span>{{ item.title }}</span><strong v-if="current !== 'catalog' || item.result" :class="item.abnormal ? 'amber' : 'muted'">{{ item.result || '--' }}</strong></div>
      </div>
      <div v-else-if="data.detail">
        <div class="detail-line">车辆名称<strong>{{ data.detail.name || '--' }}</strong></div>
        <div class="detail-line">配置<strong>{{ data.detail.trim || '--' }}</strong></div>
        <div class="detail-line">车身颜色<strong>{{ data.detail.color || '--' }}</strong></div>
        <div class="detail-line">VIN 尾号<strong>{{ data.detail.vinSuffix || '--' }}</strong></div>
        <div class="detail-line">通信协议<strong>{{ data.detail.version || '--' }}</strong></div>
      </div>
      <div v-else-if="data.balance" class="stack gap8"><b class="display">{{ data.balance.label }}</b><small>到期时间 {{ data.balance.expires || '--' }}</small></div>
      <div v-else-if="data.maintenance">
        <div class="detail-line">剩余里程<strong>{{ data.maintenance.remaining ?? '--' }} km</strong></div>
        <div class="detail-line">建议保养里程<strong>{{ data.maintenance.mileage ?? '--' }} km</strong></div>
        <div class="detail-line">建议日期<strong>{{ data.maintenance.date || '--' }}</strong></div>
      </div>
      <div v-else class="stack gap12">
        <section v-if="data.history?.length" class="glass card stack gap12">
          <h2>历史维保时间线</h2>
          <article v-for="(item,index) in data.history" :key="index" class="timeline stack gap4">
            <b class="title">{{ item.title || '维保记录' }}</b><small>{{ item.date }} · {{ item.mileage ?? '--' }} km</small><small>{{ item.shop }}</small>
          </article>
        </section>
        <div v-for="(item,index) in data.messages" :key="index" class="glass card row gap8"><i class="dot" :class="allRead?'muted':'ok'" /><div class="stack gap4"><b class="label-md">{{ item.title }}</b><small>{{ item.body }}</small></div><small class="mono-sm">{{ item.date }}</small></div>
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
        <section v-if="chart.length" class="glass card stack gap12">
          <div class="between"><h2>近期百公里{{ electric?'电耗':'油耗' }}</h2><RouterLink class="label-sm" to="/records/trend">能耗趋势<ChevronRight class="inline-arrow" :size="14" /></RouterLink></div>
          <div class="row chart"><span v-for="(entry,index) in chart" :key="index" class="stack gap4">{{ entry.value ?? '--' }}<i :style="{height:65*(entry.value ?? 0)/peak+'px'}" />{{ entry.date }}</span></div>
        </section>
        <section class="glass card stack gap12">
          <div class="between"><h2 class="row gap8"><Trophy :size="17" />车友里程排行</h2><small>模拟月榜</small></div>
            <div v-for="(leader,index) in leaders" :key="index" class="stack gap8">
              <div class="between label-md"><span>{{ index+1 }}　{{ leader.name }}</span><b class="mono-sm">{{ leader.km.toLocaleString() }} km</b><button class="pill chip row gap4" :aria-pressed="leader.liked" @click="leader.liked=!leader.liked"><ThumbsUp :size="13" :fill="leader.liked?'currentColor':'none'" />{{ leader.likes+Number(leader.liked) }}</button></div>
              <div class="range"><div :style="{width:leader.km/leaders[0].km*100+'%'}" /></div>
            </div>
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
.segment button { padding-block: 8px; }
.period input { width: 62%; margin: 0; }
.refresh { flex: none; min-height: 36px; }
.card, .back { text-align: left; }
.route { width:100%; border-radius:16px; background:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px),var(--map); background-size:22px 22px; }
.photos div { position:relative; }
.photos img { width:100%; height:104px; object-fit:cover; }
.photos span { position:absolute; bottom:6px; left:6px; }
.timeline { margin-left:6px; padding-left:16px; border-left:1px solid var(--line); position:relative; }
.timeline::before { content:''; position:absolute; top:5px; left:-5px; width:10px; height:10px; border-radius:50%; background:var(--accent); }
.overview { padding-block:10px; text-align:center; font-size:12px; color:var(--muted); }
.overview span+span { border-left:1px solid var(--line); }
.overview b { display:block; color:var(--text); font:700 20px/34px 'Space Mono',monospace; }
.chart { align-items:end; font-size:10px; color:var(--muted); }
.chart span { align-items:center; flex:1; }
.chart i { background:var(--accent); width:38%; border-radius:6px; }
.card.row div { flex:1; }
.card.row > small { max-width:82px; }
img { border-radius: 12px; }
select, input { display: block; width: 100%; margin-top: 6px; padding: 12px; border: 1px solid var(--line); border-radius: 12px; background: var(--bg); color: var(--text); }
button:disabled { opacity: .6; }
</style>
