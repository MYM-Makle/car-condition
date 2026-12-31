<script setup lang="ts">
import { ChevronRight, KeyRound, Sparkles, Route, Palette, Share2, UserPlus } from '@lucide/vue'
import { onActivated, ref } from 'vue'
import type { Vehicle } from './changan.ts'
import { useReading } from './useReading.ts'
import type { ReadVehicle, Resource } from './readings.ts'

const props = defineProps<{ vehicle: Vehicle; read:ReadVehicle }>()
const emit = defineEmits<{ notice: [string]; open: ['vehicles']; records:[Resource] }>()
const balance = useReading(props.read,'balance')
const shared = useReading(props.read,'shares')
const preview = import.meta.env.MODE === 'h5'
onActivated(() => {
  if (!balance.value && !balance.pending) void balance.load()
  if (!preview && !shared.pending) void shared.load()
})
const themes = [
  { id:'obsidian', name:'曜石黑', label:'曜石黑', color:'linear-gradient(135deg,#111317 50%,#e4e7ec 50%)' },
  { id:'ceramic', name:'极简纯白', label:'极简白', color:'linear-gradient(135deg,#f2f3f5 50%,#111317 50%)' },
  { id:'champagne', name:'黑金', label:'黑金', color:'linear-gradient(135deg,#0a0a0c 50%,#e2b085 50%)' },
  { id:'custom', name:'自定义主题', label:'自定义', color:'conic-gradient(#38bdf8,#fb7185,#fbbf24,#34d399,#38bdf8)' },
]
const theme = ref(themes.find(t => t.id === document.documentElement.dataset.theme) ?? themes[0])

const form = ref(false)
const phone = ref('')
const full = ref(true)
const shares = ref(preview ? [{ name: '家人 · 138****6021', full: true, temporary: false }] : [])

const root = document.documentElement
const mode = ref(root.dataset.mode || 'dark')
const accent = ref(root.style.getPropertyValue('--custom') || '#38bdf8')
function setTheme(value: typeof themes[number]) {
  theme.value = value
  root.dataset.theme = value.id
  root.dataset.mode = mode.value
  root.style.setProperty('--custom', accent.value)
  try {
    localStorage.setItem('eado_glass_theme', value.id)
    localStorage.setItem('eado_custom_accent',accent.value)
    localStorage.setItem('eado_custom_mode',mode.value)
  } catch {
    emit('notice', '主题仅本次生效')
  }
}

function share() {
  if (!/^1[3-9]\d{9}$/.test(phone.value)) return emit('notice', '请输入 11 位模拟手机号')
  const masked = `${phone.value.slice(0, 3)}****${phone.value.slice(-4)}`
  shares.value.push({ name: `临时访客 · ${masked}`, full: full.value, temporary: true })
  phone.value = ''
  form.value = false
  emit('notice', '已添加演示授权，未实际发送')
}


</script>

<template>
  <main class="stack gap16">
    <article class="glass panel row gap12" role="button" tabindex="0" aria-label="我的车辆与退出登录" @click="emit('open', 'vehicles')" @keydown.enter="emit('open', 'vehicles')">
      <img src="/eado/ceramic.jpg" alt="2021款 逸动 PLUS 旗舰版" />
      <div class="profile stack gap4">
        <div class="between gap8">
          <h2>{{ vehicle.plate || vehicle.name }}</h2>
          <span class="mono-sm muted">{{ vehicle.vinSuffix ? `VIN *${vehicle.vinSuffix}` : vehicle.name }}</span>
        </div>
        <p class="body-sm muted">{{ preview && !vehicle.isNev ? '1.4T 蓝鲸旗舰版 · 机油寿命 82%' : vehicle.trim }}</p>
        <div class="flow row"><button class="pill label-sm accent" @click.stop="emit('records','messages')" @keydown.enter.stop>车机流量 {{ balance.pending ? '…' : balance.value?.label || '--' }}<ChevronRight class="inline-arrow" :size="14" /></button></div>
      </div>
    </article>

    <section class="glass panel stack gap8" aria-label="主题外观与配色">
      <div class="between gap8">
        <h2 class="row gap4"><Palette class="accent" :size="18" />主题外观与配色</h2>
        <span class="body-sm accent">{{ theme.name }}</span>
      </div>
      <div class="themes gap8">
        <button v-for="item in themes" :key="item.id" class="stack gap4" :class="theme.id === item.id ? 'active' : 'glass'"
          :aria-pressed="theme.id === item.id" @click="setTheme(item)">
          <span :style="{ background: item.color }" /><span class="label-sm">{{ item.label }}</span>
        </button>
      </div>
      <div class="pill palette stack gap8 label-md">
        <div class="between muted">底色模式<div class="row label-sm"><button v-for="option in ['dark','light']" :key="option" class="chip" :class="{white:mode===option}" @click="mode=option;setTheme(themes[3])">{{ option==='dark'?'深色':'浅色' }}</button></div></div>
        <div class="between muted">主题色板<div class="row gap8">
          <button v-for="color in ['#38bdf8','#fb7185','#a78bfa','#fbbf24']" :key="color" :style="{background:color}" :aria-label="color" @click="accent=color;setTheme(themes[3])" />
          <input type="color" aria-label="自定义主题色" v-model="accent" @input="accent=($event.target as HTMLInputElement).value;setTheme(themes[3])" />
        </div></div>
      </div>
    </section>
    <section class="glass panel stack gap8" aria-label="车辆分享与授权">
      <div class="between">
        <h2 class="row gap4"><Share2 class="accent" :size="18" />车辆分享</h2>
        <button class="chip white row gap4 label-sm" @click="form = !form"><UserPlus :size="14" />新增分享</button>
        <button v-if="!preview" class="chip pill label-sm" @click="emit('records','shares')">查看授权<ChevronRight class="inline-arrow" :size="14" /></button>
      </div>
      <form v-if="form" class="pill share stack gap8" @submit.prevent="share">
        <label class="stack gap4 label-md">接收人手机号
          <input v-model.trim="phone" type="tel" autocomplete="off" maxlength="11" placeholder="输入演示手机号" required />
        </label>
        <div class="grid2 gap8">
          <button v-for="scope in [true, false]" :key="String(scope)" type="button" :class="full === scope ? 'active' : 'glass'" @click="full = scope">
            <span class="label-md">{{ scope ? '全功能用车' : '仅定位查看' }}</span>
            <span class="body-sm muted">{{ scope ? '解锁·启动·空调' : '寻车·车况状态' }}</span>
          </button>
        </div>
        <button class="label-lg submit">模拟发送 24 小时授权</button>
      </form>
      <div v-if="shares.length" class="stack gap8">
        <div v-for="(item, i) in shares" :key="i" class="pill share between gap8">
          <div class="stack gap4">
            <div class="row gap8 recipient">
              <span class="title">{{ item.name }}</span>
              <span class="duration"><span class="label-sm" :class="item.temporary ? 'amber' : 'accent'">{{ item.temporary ? '24小时有效' : '长期有效' }}</span></span>
            </div>
            <span class="body-sm muted">权限：{{ item.full ? '解锁车门 · 远程启动 · 空调' : '仅寻车定位与车况查看' }}</span>
          </div>
          <button class="glass chip danger" @click="shares.splice(i, 1); emit('notice', '已收回演示授权')"><span class="label-sm">收回</span></button>
        </div>
      </div>
      <span v-if="!preview && shared.pending" class="body-sm muted">正在查询分享关系…</span>
      <button v-else-if="shared.error" class="between gap8 body-sm muted" @click="shared.load()">{{ shared.error }} <span class="accent">重试</span></button>
      <button v-else-if="shared.value?.length" class="between gap8 body-md" @click="emit('records','shares')">
        <span>{{ shared.value[0].incoming ? '分享给我的' : '我分享的' }} · {{ shared.value.length }} 条</span>
        <span class="muted body-sm">{{ shared.value[0].label }}<ChevronRight class="inline-arrow" :size="14" /></span>
      </button>
      <span v-else-if="!shares.length" class="body-sm muted">暂无当前分享记录</span>
    </section>
    <section class="glass panel stack gap12">
      <div class="between"><h2 class="row gap4"><KeyRound :size="17" />车辆钥匙</h2><RouterLink class="body-sm muted" to="/records/keyShares">钥匙分享<ChevronRight class="inline-arrow" :size="14" /></RouterLink></div>
    </section>
    <section class="glass panel stack gap8 scenes">
      <RouterLink class="between body-md" to="/climate"><span class="row gap8"><Sparkles :size="16" />早高峰通勤自动热车</span><small>定时备车<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
      <RouterLink class="between divided body-md" to="/find"><span class="row gap8"><Route :size="16" />行车轨迹自动记录</span><small>查看轨迹<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
    </section>
    <details class="glass panel scenes">
      <summary class="label-md">车辆信息与账号管理</summary>
      <div class="stack gap8 divided">
      <RouterLink class="between body-md" to="/records/detail">车辆详情 <small>查看配置<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
      <RouterLink class="between divided body-md" to="/control-history">操作历史 <small>查看车控回执<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
      <RouterLink class="between divided body-md" to="/records/permissions">车辆权限 <small>查看权限<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
      <RouterLink class="between divided body-md" to="/records/messages">流量 · OTA · 消息 <small>查看消息<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
      <RouterLink class="between divided body-md" to="/records/media">历史照片 <small>查看相册<ChevronRight class="inline-arrow" :size="14" /></small></RouterLink>
      <RouterLink class="between divided body-md" to="/vehicles">切换车辆 / 退出登录 <span><ChevronRight class="inline-arrow" :size="14" /></span></RouterLink>
      </div>
    </details>
  </main>
</template>

<style scoped>
article img { width: 80px; height: 56px; object-fit: cover; border-radius: 12px; flex: none; }
.profile { min-width: 0; flex: 1; }
.profile .mono-sm { overflow-wrap: anywhere; }
.flow, .ble { padding-top: 4px; }
.flow .pill, .duration { padding: 4px 8px; }
.themes { display: grid; grid-template-columns: repeat(4, 1fr); }
.themes button { padding: 8px; border-radius: 12px; align-items: center; }
.palette { border-radius:16px; padding:12px; }
.palette .gap8 button { width:20px; height:20px; border-radius:50%; }
.palette input { width:26px; height:24px; }
.themes span:first-child { width: 24px; height: 24px; border-radius: 50%; border: 1px solid var(--line); }
.share { padding: 10px; border-radius: 12px; }
.share .chip, .duration { flex: none; white-space: nowrap; }
.recipient { flex-wrap: wrap; }
form input, form .grid2 button { border-radius: 8px; padding: 8px 12px; text-align: left; }
form input { background: var(--raised); border: 1px solid var(--line); font-size: 16px; }
form .label-md { display: block; }
.submit { padding: 8px; border-radius: 99px; background: var(--accent); color: var(--bg); }
summary { cursor:pointer; }
details[open] summary { margin-bottom:10px; }
.scenes .between { padding-bottom: 4px; }
.scenes .between:first-child { padding-top: 4px; }
@media (max-width: 359px) {
  article img { width: 73px; }
  article { gap: 8px; }
}
</style>
