<script setup lang="ts">
import { ref } from 'vue'
import { Snowflake, Wind, Thermometer, Repeat, Leaf, Sparkles, Heater, Clock, Minus, Plus, Keyboard } from '@lucide/vue'
const props = defineProps<{preview:boolean; logs:{label:string;time:string}[]}>()
const emit = defineEmits<{log:[string]; notice:[string]}>()
const climate = defineModel<{target:number;fan:number;modes:string[];time:string;preset:string;fragrance:boolean}>({required:true})
const draft = ref({...climate.value,modes:[...climate.value.modes]})
const modes = [['A/C',Snowflake],['吹面',Wind],['除霜',Thermometer],['内循环',Repeat],['车载香氛',Leaf],['智能杀菌',Sparkles],['方向盘加热',Heater],['定时备车',Clock]] as const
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
  const active = name==='车载香氛' ? draft.value.fragrance : draft.value.modes.includes(name)
  if (name==='车载香氛') draft.value.fragrance = !active
  else if (active) draft.value.modes = draft.value.modes.filter(item=>item!==name)
  else draft.value.modes.push(name)
  update(name+(active?' · 关':' · 开'))
}
</script>

<template>
  <main class="stack gap12">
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
        <button v-for="([name,icon],index) in modes" :key="name" class="label-sm" :class="[(name==='车载香氛'?draft.fragrance:draft.modes.includes(name))?'active':'glass',index<4?'stack gap4':'row gap8 feature']" @click="toggle(name)">
          <component :is="icon" :size="15" />{{ name }}
          <small v-if="index>=4">{{ name==='车载香氛' ? draft.fragrance?'开':'关' : !draft.modes.includes(name)?'关':index===7?draft.time:'开' }}</small>
        </button>
      </div>
    </section>
    <section class="glass card row gap12"><Keyboard :size="18" /><div class="stack"><h2>车控 PIN 免密有效期</h2><small>{{ preview ? '当前：'+duration+' 分钟内免重复输 PIN':'暂无车端授权信息' }}</small></div><button class="pill chip label-sm" @click="preview ? duration=duration===15?30:15 : emit('notice','未接入车控授权设置')">修改</button></section>
    <section class="glass card stack gap4">
      <div class="between"><h2>指令执行日志</h2><small>{{ preview?'MQTT 模拟回执':'MQTT 回执' }}</small></div>
      <small v-if="!preview">暂无可用回执</small>
      <div v-for="(entry,index) in preview?[...logs,...examples].slice(0,20):[]" :key="index" class="pill row gap8 label-md"><i class="dot ok" /><span class="stack">{{ entry.label }}<small class="mono-sm">{{ entry.time }}</small></span>成功</div>
    </section>
  </main>
</template>

<style scoped>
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
.feature small { margin-left:auto; }
div.pill { padding:10px; }
@media(max-width:360px) { .thermo { padding:6px;gap:4px; } .feature { gap:3px; } }
</style>
