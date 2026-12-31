<script setup lang="ts">
import { ref } from 'vue'
import { Snowflake, Wind, Thermometer, Repeat, Sparkles, Heater, Clock, Minus, Plus, Keyboard } from '@lucide/vue'
import type { Condition } from './changan.ts'
import type { ReadVehicle } from './readings.ts'
import { useReading } from './useReading.ts'
const props = defineProps<{preview:boolean; logs:{label:string;time:string}[]; read:ReadVehicle; car?:Condition; busy:boolean}>()
const targets = ref<Record<string,number>>({})
const plans = useReading(props.read,'plans')
const history = useReading(props.read,'planHistory')
const detail = useReading(props.read,'plan')
const status = useReading(props.read,'planStatus')
const selected = ref('')
const task = ref('')
async function refresh() {
  selected.value = task.value = ''
  await plans.load()
  targets.value = Object.fromEntries((plans.value?.entries ?? []).map(plan=>[plan.id,plan.temperature ?? 26]))
  if (plans.value?.protocol === 'TLV') await history.load()
}
if (!props.preview) void refresh()
const emit = defineEmits<{log:[string]; notice:[string]; operate:[string]}>()
const climate = defineModel<{target:number;fan:number;modes:string[];time:string;preset:string}>({required:true})
const draft = ref({...climate.value,modes:[...climate.value.modes]})
const modes = [['A/C',Snowflake],['吹面',Wind],['除霜',Thermometer],['内循环',Repeat],['智能杀菌',Sparkles],['方向盘加热',Heater],['定时备车',Clock]] as const
const duration = ref(15)
const examples = [
  {label:'LockDoor · 远程闭锁',time:'12/28 21:42:10'},
  {label:'OpenAir · 空调 24°C',time:'12/28 18:10:04'},
  {label:'OpenEngine · 远程启动',time:'12/28 08:00:02'},
]
function update(label:string) {
  if (!props.preview) return emit('notice','仅预览设置，未向车辆发送指令')
  climate.value = {...draft.value,modes:[...draft.value.modes],preset:''}
  emit('log',label)
}
function toggle(name:string) {
  const active = draft.value.modes.includes(name)
  if (active) draft.value.modes = draft.value.modes.filter(item=>item!==name)
  else draft.value.modes.push(name)
  update(name+(active?' · 关':' · 开'))
}
</script>

<template>
  <main class="stack gap12 headerless">
    <template v-if="!preview">
      <section class="glass panel stack gap12 climate-panel">
        <div class="between"><h2 class="row gap4"><Snowflake :size="17" />车内温度</h2><span class="body-sm muted">车外 {{ car?.outside ?? '--' }}°C</span></div>
        <div class="temperature"><strong>{{ car?.temperature ?? '--' }}</strong>°C</div>
        <div class="between body-md"><span class="row gap4"><Thermometer :size="16" />设定 {{ car?.acTarget ?? '--' }}°C</span><span class="row gap4"><Wind :size="16" />风量 {{ car?.acFan ?? '--' }} 档</span></div>
        <small v-if="plans.value?.protocol==='TLV'">调温后先保存，再单独启动。启动空调可能启动发动机，关闭请使用官方应用。</small>
        <small v-else>仅支持查看当前车况和计划。</small>
      </section>
      <section class="glass card stack gap8">
        <div class="between"><h2>备车计划</h2><button class="chip pill label-sm" :disabled="busy || plans.pending || history.pending" @click="refresh">刷新计划</button></div>
        <RouterLink class="body-sm accent" to="/records/permissions">车控协议：{{ plans.pending ? '查询中' : plans.value?.protocol || '未确认' }} · 查看车辆权限</RouterLink>
        <small v-if="!plans.value?.entries.length">{{ plans.pending ? '正在查询…' : plans.error || '暂无备车计划' }}</small>
        <div v-for="(plan,index) in plans.value?.entries" :key="plan.id || index" class="glass card stack gap4">
          <div class="between"><b>{{ plan.title }}</b><small>{{ plan.enabled == null ? '状态未知' : plan.enabled ? '已启用' : '未启用' }}</small></div>
          <small>{{ plan.days }} {{ plan.time }} {{ plan.ahead == null ? '' : '提前 '+plan.ahead/60+' 分钟' }}</small>
          <span class="body-md">设定 {{ plan.temperature ?? '--' }}°C · 风量 {{ plan.wind ?? '--' }} 档</span>
          <div v-if="plans.value?.protocol==='TLV' && plan.controllable" class="stack gap12 air-adjust">
            <div class="thermo between gap12">
              <button class="round pill" aria-label="降低温度" :disabled="busy || targets[plan.id]<=16" @click="targets[plan.id]--"><Minus :size="18" /></button>
              <div class="stack gap4"><small>计划温度</small><b class="display">{{ targets[plan.id] }}°C</b></div>
              <button class="round pill" aria-label="升高温度" :disabled="busy || targets[plan.id]>=32" @click="targets[plan.id]++"><Plus :size="18" /></button>
            </div>
            <button class="primary" :disabled="busy" @click="emit('operate',['TLVAir',targets[plan.id]===plan.temperature?'start':'save',plan.id,plan.temperature,targets[plan.id],plan.wind].join(':'))">
              <Snowflake :size="18" />{{ targets[plan.id]===plan.temperature ? '远程启动空调' : '保存计划温度' }} · {{ targets[plan.id] }}°C
            </button>
          </div>
          <small v-else-if="plans.value?.protocol==='TLV'">仅支持未启用定时预约、只含空调的兼容计划。</small>
          <button v-if="plans.value?.protocol==='TLV' && plan.id" class="chip pill label-sm" @click="selected=plan.id; detail.load({id:plan.id})">查看详情</button>
          <template v-if="selected && selected===plan.id">
            <small v-if="detail.value">{{ detail.value.title }} {{ detail.value.time }} · {{ detail.value.temperature ?? '--' }}°C · {{ detail.value.wind ?? '--' }} 档 {{ detail.value.status }}</small>
            <small v-else>{{ detail.error || '查询中…' }}</small>
          </template>
        </div>
      </section>
      <div id="climate-control" />
      <section v-if="plans.value?.protocol==='TLV'" class="glass card stack gap8">
        <h2>备车历史</h2>
        <small v-if="!history.value?.length">{{ history.pending ? '查询中…' : history.error || '暂无历史记录' }}</small>
        <div v-for="(entry,index) in history.value" :key="index" class="stack gap4">
          <span class="body-md">{{ entry.title }} {{ entry.days }} {{ entry.time }} {{ entry.status }}</span>
          <button v-if="entry.task" class="chip pill label-sm" @click="task=entry.task; status.load({id:task})">查询执行状态</button>
          <small v-if="task && task===entry.task">{{ status.error || status.value || '查询中…' }}</small>
        </div>
      </section>
      <RouterLink class="glass card between body-md" to="/control-history">操作历史 <small>查看车控回执 ›</small></RouterLink>
    </template>
    <template v-else>
    <section class="glass panel stack gap8">
      <div class="between"><h2 class="row gap4"><Snowflake :size="15" />座舱温控与风量</h2><span class="pill chip row gap4 label-sm"><i class="dot ok" />AUTO 自动恒温</span></div>
      <div class="thermo row gap12">
        <div class="dial" :style="{'--angle':(draft.target-16)*14+'deg'}"><b class="display">{{ draft.target }}°</b><small>16° – 32°C</small></div>
        <div class="settings stack gap12">
          <div class="between label-sm muted">
            <button class="round pill" aria-label="降低温度" :disabled="draft.target<=16" @click="draft.target--;update('空调 · '+draft.target+'°C')"><Minus :size="15" /></button>温度调节
            <button class="round pill" aria-label="升高温度" :disabled="draft.target>=32" @click="draft.target++;update('空调 · '+draft.target+'°C')"><Plus :size="15" /></button>
          </div>
          <div class="between label-sm muted">风量档位<span class="mono-sm accent">{{ draft.fan }} 档</span></div>
          <div class="row gap4 bars"><button v-for="level in 5" :key="level" :style="{height:[8,12,14,16,20][level-1]+'px'}" :aria-label="'风量'+level+'档'" :class="{on:level<=draft.fan}" @click="draft.fan=level;update('风量 · '+level+' 档')" /></div>
        </div>
      </div>
      <div class="modes gap8">
        <button v-for="([name,icon],index) in modes" :key="name" class="label-sm" :class="[draft.modes.includes(name)?'active':'glass',index<4?'stack gap4':'row gap8 feature']" @click="toggle(name)">
          <component :is="icon" :size="15" />{{ name }}
          <small v-if="index>=4">{{ !draft.modes.includes(name)?'关':name==='定时备车'?draft.time:'开' }}</small>
        </button>
      </div>
    </section>
    <section class="glass card row gap12"><Keyboard :size="18" /><div class="stack"><h2>车控 PIN 免密有效期</h2><small>{{ preview ? '当前：'+duration+' 分钟内免重复输 PIN':'暂无车端授权信息' }}</small></div><button class="pill chip label-sm" @click="preview ? duration=duration===15?30:15 : emit('notice','未接入车控授权设置')">修改</button></section>
    <section class="glass card stack gap4">
      <div class="between"><h2>指令执行日志</h2><small>{{ preview?'MQTT 模拟回执':'MQTT 回执' }}</small></div>
      <small v-if="!preview">暂无可用回执</small>
      <div v-for="(entry,index) in preview?[...logs,...examples].slice(0,20):[]" :key="index" class="pill row gap8 label-md"><i class="dot ok" /><span class="stack">{{ entry.label }}<small class="mono-sm">{{ entry.time }}</small></span>成功</div>
    </section>
    </template>
  </main>
</template>

<style scoped>
.climate-panel { background:radial-gradient(ellipse at 50% 50%,var(--highlight),transparent 70%),var(--raised); }
.temperature { text-align:center; font-size:20px; line-height:1.2; }
.temperature strong { font-size:54px; letter-spacing:-2px; font-weight:500; margin-right:4px; }
#climate-control:empty { display:none; }
.air-adjust { margin:8px 0; text-align:center; }
.thermo { padding:12px; border-radius:12px; border:1px solid var(--line); background:var(--raised); }
.dial { width:40%; max-width:124px; height:96px; position:relative; display:flex; flex-direction:column; align-items:center; justify-content:center; }
.dial::before { content:''; position:absolute; width:min(106px,100%); aspect-ratio:1; top:8px; border-radius:50%; background:conic-gradient(from 248deg,var(--accent) var(--angle),var(--line) 0 224deg,transparent 0); mask:radial-gradient(closest-side,transparent 85%,black 87%); }
.dial small { font-size:10px; }
.settings,.bars button,.card .stack { flex:1; }
.bars { align-items:end; }
.bars button { border-radius:8px; background:var(--line); }
.bars button.on { background:var(--accent); }
.modes { display:grid; grid-template-columns:repeat(4,1fr); }
.modes button,div.pill { padding:8px; align-items:center; border-radius:12px; }
.modes .feature { grid-column:span 2; min-height:50px; }
.modes .feature:last-child { grid-column:1/-1; }
.feature small { margin-left:auto; }
div.pill { padding:10px; }
@media(max-width:360px) { .thermo { padding:6px;gap:4px; } .feature { gap:3px; } }
</style>
