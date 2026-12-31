<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { router, goBack } from './router.ts'
import { App as NativeApp } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { SecureStorage } from '@aparajita/capacitor-secure-storage'
import { ArrowLeft, LoaderCircle } from '@lucide/vue'
import { ApiError, executeVehicleCommand, vehicleControlKey, getCondition, getVehicles, vehicleSession, type Condition, type Vehicle } from './changan.ts'
import { api, endpoint, gateway, type Account, type WebSession } from './client.ts'
import { climateAction, executeClimate, parsers, readVehicle, type Query, type Resource, type Readings } from './readings.ts'
import Dashboard from './Dashboard.vue'
import { savedPin, forgetPin, rememberPin, pinScope } from './windowPin.ts'

const preview = import.meta.env.MODE === 'h5' ? import('./preview.ts') : null
const session = shallowRef<Account>()
const demo = ref(false)
const vehicles = shallowRef<Vehicle[]>([])
const current = shallowRef<Vehicle>()
const condition = shallowRef<Condition>()
const loading = ref<'start' | 'list' | 'condition' | ''>('start')
const error = ref('')
const route = useRoute()
const subtitles:Record<string,string> = {
  month:'行程与能耗分析', day:'行程与能耗分析', history:'保养周期与记录', diagnosis:'全车电子系统检测',
  scan:'动力 · 底盘 · 电器 · 全车电子透视', climate:'座舱状态 · 备车计划', messages:'车机生态 · 固件版本 · 远程相册',
}
const loginPath = '/login'
const guard = router.beforeEach(to => {
  if (loading.value === 'start') return
  if (!session.value && !to.meta.public) return loginPath
  if (session.value && to.meta.public) return '/home'
  if (session.value && !current.value && !loading.value && !['vehicles','linkVehicle','security'].includes(String(to.name))) return '/vehicles'
})
watch(() => route.name, () => {
  document.title = `${route.meta.title || '逸动云控'}${preview || demo.value ? '（模拟数据）' : ''}`
},{immediate:true})
let revision = 0

async function signOut(reason = '') {
  ++revision
  loading.value = ''
  session.value = current.value = condition.value = undefined
  vehicles.value = []
  error.value = reason
  void router.replace(loginPath)
  if (preview) return
  if (gateway) {
    loading.value = 'start'
    try { await Promise.all([api('auth/logout',{}),reason || demo.value ? undefined : forgetPin()]) }
    catch { error.value = '未能连接服务完成退出，请重试' }
    finally { loading.value = '' }
    return
  }
  try {
    await Promise.all([SecureStorage.removeItem('session'),reason ? undefined : forgetPin()])
  } catch {
    error.value = '本机登录信息清理失败，请在系统设置中清除应用数据'
  }
}

async function read<K extends Resource>(name: K, query: Query = {}): Promise<Readings[K]> {
  const account = session.value, car = current.value
  if (!account || !car) throw new ApiError('请选择车辆')
  try {
    if (preview) return (await preview).sample(car,name,query)
    if ('demo' in account) {
      if (name === 'violations') return await api<Readings[K]>(endpoint(name,car.id),query)
      if (query.authorization) throw new ApiError('查询参数错误')
      const search = new URLSearchParams()
      for (const [key,value] of Object.entries(query)) if (value) search.set(key,value)
      const result = await api<Readings[K]>(endpoint(name,car.id)+(search.size ? '?'+search : ''))
      return name === 'permissions' ? parsers.permissions(result) as Readings[K] : result
    }
    return await readVehicle(account,car,name,query)
  } catch (e) {
    if (session.value === account && current.value === car && e instanceof ApiError && ['2','46000','1005'].includes(e.code)) await signOut(e.message)
    throw e
  }
}

async function operateVehicle(command:string, pin:string | null, remember:boolean) {
  const account = session.value, car = current.value, request = revision
  if (!account || !car || preview || demo.value) throw new ApiError('请确认车辆')
  const scope = pinScope(account.expiresAt,car.id)
  const usingSaved = pin===null
  const path = 'vehicles/'+encodeURIComponent(car.id)+'/window-'
  try {
    const publicKey = 'demo' in account ? (await api<{publicKey:string}>(path+'key',{command})).publicKey : await vehicleControlKey(account,car)
    const { JSEncrypt } = await import('jsencrypt')
    const rsa = new JSEncrypt()
    rsa.setPublicKey(publicKey)
    if (pin===null) pin = await savedPin(scope)
    if (!/^\d{6}$/.test(pin)) throw new ApiError('请输入六位车控密码')
    const ciphertext = rsa.encrypt(pin)
    if (usingSaved || !remember) pin = ''
    if (!ciphertext) throw new ApiError('车控密码加密失败，未发送指令')
    const climate = climateAction(command)
    if (request !== revision || current.value !== car || account !== session.value || route.name !== (climate ? 'climate' : 'home')) throw new ApiError('页面或车辆已变更，未发送指令')
    const result = 'demo' in account ? await api<{completed:boolean}>(path+'control',{command,ciphertext})
      : climate ? await executeClimate(account,car,command,ciphertext,()=>request===revision && current.value===car && account===session.value && route.name==='climate')
      : await executeVehicleCommand(account,car,command,ciphertext)
    if (result.completed !== true) throw new ApiError('未取得车辆执行回执，请核实车况')
    let message = ''
    if (request === revision && session.value === account && current.value === car) {
      if (!usingSaved && remember && pin) {
        try {
          await rememberPin(scope,pin)
          message = '，已加密记住车控码'
        } catch { message = '，但未能保存车控码' }
        finally { pin = '' }
      }
      if (session.value === account && current.value === car) void load(car)
    }
    return message
  } catch (cause) {
    if (usingSaved && account===session.value && cause instanceof ApiError && cause.code==='PIN_INVALID') await forgetPin().catch(()=>{})
    if (account === session.value && cause instanceof ApiError && ['2','46000','1005'].includes(cause.code)) await signOut(cause.message)
    throw cause
  } finally {
    pin = ''
  }
}

async function simulate(patch: Partial<Condition>, command?: string) {
  const car = current.value, account = session.value, request = revision
  if (!condition.value || !car || !account) throw new ApiError('请先刷新车况')
  if (preview) {
    if (patch.engine != null) patch.headlights = patch.positionLights = patch.engine
    condition.value = { ...condition.value, ...patch }
  } else if ('demo' in account && account.demo) {
    try {
      const reply = await api<{ simulated:boolean; command?:string; condition:Condition }>(`vehicles/${encodeURIComponent(car.id)}/simulation`,command ? {command} : patch)
      if (request !== revision || !reply.simulated || reply.command !== command) throw new ApiError('模拟回执不匹配，请刷新车况')
      condition.value = reply.condition
    } catch (e) {
      if (request === revision && e instanceof ApiError && e.code === '2') await signOut(e.message)
      throw e
    }
  }
}

async function load(car?: Vehicle) {
  const account = session.value
  if (!account) return
  const request = ++revision
  error.value = ''
  const selected = current.value?.id
  if (selected !== car?.id) condition.value = undefined
  current.value = car
  try {
    if (!car) {
      loading.value = 'list'
      vehicles.value = []
      const list = preview ? (await preview).vehicles : 'demo' in account ? await api<Vehicle[]>('vehicles') : await getVehicles(account)
      if (revision !== request) return
      vehicles.value = list
      current.value = car = list.find(item => item.id === selected) ?? list[0]
      if (!car) return
      if (route.name === 'linkVehicle') {
        if (history.state?.back === '/vehicles') router.back()
        else void router.replace('/vehicles')
      }
    }
    loading.value = 'condition'
    const updated = preview ? await (await preview).condition(car, condition.value) : 'demo' in account ? await api<Condition>(endpoint('condition',car.id)) : await getCondition(account, car)
    if (revision === request) condition.value = updated
  } catch (cause) {
    // 切车或退出后，旧请求不能更新当前车辆或清掉新会话。
    if (request !== revision) return
    if (cause instanceof ApiError && ['2', '46000', '1005'].includes(cause.code)) {
      await signOut(cause.message)
    } else {
      error.value = cause instanceof ApiError ? cause.message : '读取失败，请稍后重试'
    }
  } finally {
    if (revision === request) {
      loading.value = ''
      if (session.value && !current.value && route.name !== 'linkVehicle') void router.replace('/vehicles')
    }
  }
}

function signedIn(value: Account) {
  session.value = value
  if ('token' in value && value.refreshToken) value.persist = async () => {
    if (session.value !== value) throw new ApiError('登录已失效','2')
    await SecureStorage.setItem('session',JSON.stringify(value))
  }
  if ('demo' in value) demo.value = value.demo
  if (route.meta.public) void router.replace('/home')
  void load()
}

function select(car:Vehicle) {
  if (current.value?.id !== car.id) void load(car)
  goBack()
}

onBeforeUnmount(guard)
onMounted(async () => {
  if (Capacitor.getPlatform() === 'android') {
    void NativeApp.addListener('backButton', () => {
      if (route.name === 'home' || route.name === 'login' || (route.name === 'vehicles' && !current.value)) void NativeApp.minimizeApp()
      else goBack()
    })
  }
  if (preview) {
    if (route.meta.public) { loading.value = ''; return }
    return signedIn({token:'',expiresAt:0,deviceId:''})
  }
  if (gateway) {
    try {
      const account = await api<WebSession>('auth/session')
      demo.value = account.demo
      if (account.expiresAt > Date.now()) return signedIn(account)
    } catch { error.value = '无法连接车辆服务，请刷新页面重试' }
    loading.value = ''
    if (!route.meta.public) void router.replace(loginPath)
    return
  }
  if (!Capacitor.isNativePlatform()) { loading.value = ''; void router.replace('/login'); return }
  void SystemBars.setStyle({ style: SystemBarsStyle.Dark })
  void NativeApp.addListener('appStateChange', ({ isActive }) => {
    if (isActive && session.value && session.value.expiresAt <= Date.now()) void signOut('登录有效期已到，请重新登录')
  })
  try {
    const saved = await SecureStorage.getItem('session')
    if (saved) {
      const restored = JSON.parse(saved)
      if (!restored?.token || !restored.deviceId || !(restored.expiresAt > Date.now())) {
        return void signOut('本机登录信息无效或已到期，请重新登录')
      }
      const account = await vehicleSession(restored)
      if (account !== restored) await SecureStorage.setItem('session',JSON.stringify(account))
      return signedIn(account)
    }
  } catch (cause) {
    if (cause instanceof ApiError && ['2','46000','1005'].includes(cause.code)) return void signOut(cause.message)
    error.value = cause instanceof ApiError ? cause.message : '无法恢复会话，请重新登录'
  }
  loading.value = ''
  if (!route.meta.public) void router.replace(loginPath)
})
</script>

<template>
  <div class="stage-ambient" :class="{ secondary: !route.meta.tab }">
    <header v-if="route.meta.title" class="topbar subhead row gap8">
      <button v-if="route.name !== 'vehicles' || current" class="pill round" aria-label="返回" @click="goBack"><ArrowLeft :size="19" /></button>
      <div class="stack sub-title">
        <h1>{{ route.meta.title }}</h1>
        <small v-if="subtitles[String(route.name)]">{{ ['month','day','history'].includes(String(route.name)) && current?.plate ? current.plate+' · ' : '' }}{{ subtitles[String(route.name)] }}</small>
      </div>
      <span v-if="demo || preview || route.meta.simulation" class="pill chip label-sm accent">模拟</span>
    </header>
    <div v-if="loading === 'start'" class="empty"><LoaderCircle class="spin" /></div>
    <template v-else-if="route.meta.public && !session">
      <div v-if="!route.meta.title" class="welcome-car">
        <img src="/eado/ceramic.jpg" alt="逸动 PLUS" />
        <div class="stack gap4"><h1>欢迎回来</h1><small>登录车主账号，查看车辆状态与行程</small></div>
      </div>
      <RouterView :notice="error" :demo="demo" @signed-in="signedIn" />
    </template>
    <RouterView v-else-if="session && ['vehicles','linkVehicle','security'].includes(String(route.name))" :current="current" :vehicles="vehicles" :loading="loading === 'list'" :error="current ? '' : error"
      :diagnostics="session.loginDiagnostics" :renewable="'demo' in session ? !!session.renewable : !!session.refreshToken" :demo="demo || !!preview" @select="select" @refresh="load()" @logout="signOut()" />
    <div v-else-if="loading === 'list'" class="empty"><LoaderCircle class="spin" />正在获取车辆</div>
    <Dashboard v-if="session && current && !route.meta.public" :key="current.id" :vehicle="current" :data="condition" :loading="!!loading" :error="error" :read="read" :demo="demo"
      :expires-at="session.expiresAt" :simulate="simulate" :operate-vehicle="operateVehicle" @refresh="load(current)" />
  </div>
</template>
