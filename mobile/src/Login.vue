<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Capacitor } from '@capacitor/core'
import { SecureStorage } from '@aparajita/capacitor-secure-storage'
import { ApiError, login, sendCode, vehicleSession } from './changan.ts'
import { api, gateway, type Account, type WebSession } from './client.ts'
import OfficialApp from './OfficialApp.vue'
import { bindPinOwner } from './windowPin.ts'

const props = defineProps<{ notice: string; demo: boolean }>()
const emit = defineEmits<{ signedIn: [Account] }>()
const preview = import.meta.env.MODE === 'h5' || props.demo
const mobile = ref(preview ? '演示账号' : '')
const code = ref('')
const route = useRoute()
const router = useRouter()
const codeInput = ref<HTMLInputElement>()
const pending = ref<'sms' | 'login' | ''>('')
const message = ref('')
const errorCode = ref('')
const remaining = ref(0)
const sent = ref(false)
const validPhone = computed(() => /^1[3-9]\d{9}$/.test(mobile.value))
let timer: number

watch(() => route.name, () => {
  code.value = message.value = ''
  sent.value = false
})

function countdown(until: number) {
  clearInterval(timer)
  function tick() {
    remaining.value = Math.max(0, Math.ceil((until - Date.now()) / 1000))
    if (!remaining.value) clearInterval(timer)
  }
  timer = window.setInterval(tick, 1000)
  tick()
}

onMounted(async () => {
  if (preview) return
  try {
    const until = Number(gateway ? localStorage.getItem('smsUntil') : await SecureStorage.getItem('smsUntil'))
    if (until > Date.now() && until <= Date.now()+60000) countdown(until)
  } catch {}
})
onBeforeUnmount(() => clearInterval(timer))

async function submit(mode: 'sms' | 'login') {
  if (pending.value || (mode === 'sms' && remaining.value)) return
  errorCode.value = ''
  if (props.demo) {
    pending.value = 'login'
    try { emit('signedIn',await api<WebSession>('auth/login',{})) }
    catch { message.value = '模拟服务连接失败，请重试' }
    finally { pending.value = '' }
    return
  }
  if (preview) {
    if (mode === 'sms') {
      code.value = '000000'
      countdown(Date.now() + 60000)
    } else emit('signedIn', { token: '', expiresAt: 0, deviceId: '' })
    return
  }
  if (!validPhone.value) return void (message.value = '请输入正确的 11 位手机号')
  if (mode === 'login' && !/^\d{4,8}$/.test(code.value)) return void (message.value = '请输入短信验证码')
  if (!gateway && !Capacitor.isNativePlatform()) return void (message.value = '请在手机 App 内登录')
  message.value = ''
  pending.value = mode
  try {
    if (mode === 'sms') {
      if (gateway) {
        const account = await api<WebSession>('auth/session')
        if (account.expiresAt > Date.now()) return emit('signedIn',account)
        const until = Number(localStorage.getItem('smsUntil'))
        if (until > Date.now() && until <= Date.now()+60000) return countdown(until)
        await api('auth/sms',{mobile:mobile.value})
      } else await sendCode(mobile.value)
      sent.value = true
      const until = Date.now() + 60000
      countdown(until)
      if (gateway) localStorage.setItem('smsUntil',String(until))
      else await SecureStorage.setItem('smsUntil', String(until))
      codeInput.value?.focus()
    } else {
      let deviceId = gateway ? '' : await SecureStorage.getItem('deviceId')
      if (!gateway && !deviceId) {
        deviceId = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
        await SecureStorage.setItem('deviceId', deviceId)
      }
      const phone = mobile.value
      if (gateway) {
        const account = await api<WebSession>('auth/login',{mobile:phone,vercode:code.value})
        await bindPinOwner(phone,account.expiresAt)
        emit('signedIn',account)
        return
      }
      if (!deviceId) throw new ApiError('无法获取设备标识')
      const session = await vehicleSession(await login(phone, code.value, deviceId))
      await bindPinOwner(phone,session.expiresAt)
      await SecureStorage.setItem('session', JSON.stringify(session))
      emit('signedIn', session)
    }
  } catch (error) {
    if (error instanceof ApiError) errorCode.value = error.code
    message.value = error instanceof ApiError ? error.message : '无法使用安全存储，请检查设备后重试'
  } finally {
    pending.value = ''
  }
}
</script>

<template>
  <main v-if="route.name === 'register'" class="subpage stack gap16">
    <section class="glass panel stack gap16">
      <h2>使用长安汽车官方账号</h2>
      <p class="body-md">在长安汽车 App 的登录或注册页，使用购车预留或接收车辆分享的手机号，按提示完成验证。</p>
      <p class="body-sm muted">如果用验证码已经能看到车辆，沿用原账号即可，无需重复注册。</p>
      <OfficialApp />
    </section>
    <section class="glass card stack gap12">
      <h2>返回逸动云控</h2>
      <p class="body-md muted">用同一手机号登录后，系统会查询这个账号已绑定和获授权的车辆。注册新账号不会自动绑定车辆。</p>
      <button type="button" class="link" @click="router.replace('/login')">{{ preview ? '返回体验登录' : '使用验证码登录' }}</button>
    </section>
  </main>
  <form v-else class="login" @submit.prevent="submit('login')">
    <section class="glass panel stack gap12">
    <div class="stack gap4"><span class="label-sm">手机号</span>
    <label class="field">
      <strong>+86</strong>
      <input v-model.trim="mobile" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="11"
        placeholder="请输入手机号" aria-label="手机号" :readonly="preview || !!pending" @input="code = message = ''; sent = false" />
    </label></div>
    <div v-if="!demo" class="stack gap4"><span class="label-sm">短信验证码</span>
      <div class="row gap8 sms"><div class="field">
      <input ref="codeInput" v-model.trim="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8"
        placeholder="请输入验证码" aria-label="验证码" :readonly="preview || !!pending" @input="message = ''" />
      </div><button class="glass label-sm" type="button" :disabled="!!pending || remaining > 0" @click="submit('sms')">
        {{ pending === 'sms' ? '发送中…' : remaining ? `${remaining}s 后重发` : '获取验证码' }}
      </button>
    </div>
    </div>
    <div v-if="message || (remaining && sent && !code) || (notice && !mobile)" class="feedback" role="status">
      <span v-if="message"><b v-if="errorCode">{{ errorCode }} · </b>{{ message }}</span>
      <span v-else-if="remaining && sent && !code" class="sent">验证码已发送，请查收短信</span>
      <span v-else-if="notice && !mobile">{{ notice }}</span>
    </div>
    <button class="primary" :disabled="!!pending" :aria-busy="pending === 'login'">登录</button>
    </section>
  </form>
</template>

<style scoped>
.feedback { overflow-wrap:anywhere; white-space:pre-wrap; }
.sms .field { flex:1; min-width:0; }
.sms button { border-radius:12px; padding:14px 12px; }
.login .primary { height:44px; font-size:14px; }
</style>
