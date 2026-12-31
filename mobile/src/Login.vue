<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Capacitor } from '@capacitor/core'
import { SecureStorage } from '@aparajita/capacitor-secure-storage'
import { ArrowRight, Eye, EyeOff } from '@lucide/vue'
import { ApiError, login, loginKey, sendCode, vehicleSession, type LoginKey } from './changan.ts'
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
const byPassword = computed(() => !preview && route.name === 'pass')
const passphrase = ref('')
const reveal = ref(false)
const codeInput = ref<HTMLInputElement>()
const pending = ref<'sms' | 'login' | ''>('')
const message = ref('')
const remaining = ref(0)
const sent = ref(false)
const validPhone = computed(() => /^1[3-9]\d{9}$/.test(mobile.value))
let timer: number

watch(() => route.name, () => {
  passphrase.value = code.value = message.value = ''
  sent.value = reveal.value = false
})

async function encryptLogin(deviceId: string) {
  const key = gateway ? await api<LoginKey>('auth/login-key',{mobile:mobile.value}) : await loginKey(mobile.value,deviceId)
  try {
    const { JSEncrypt } = await import('jsencrypt')
    const rsa = new JSEncrypt()
    rsa.setPublicKey(key.publicKey)
    const ciphertext = rsa.encrypt(passphrase.value)
    if (ciphertext) return { ciphertext, enKeyId:key.enKeyId }
  } catch { throw new ApiError('密码加密失败，请使用验证码登录') }
  throw new ApiError('密码加密失败，请使用验证码登录')
}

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
  if (!Capacitor.isNativePlatform()) return
  const until = Number(await SecureStorage.getItem('smsUntil').catch(() => null))
  if (until > Date.now()) countdown(until)
})
onBeforeUnmount(() => clearInterval(timer))

async function submit(mode: 'sms' | 'login') {
  if (pending.value || (mode === 'sms' && remaining.value)) return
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
  if (byPassword.value && !passphrase.value) return void (message.value = '请输入账号密码')
  if (!byPassword.value && mode === 'login' && !/^\d{4,8}$/.test(code.value)) return void (message.value = '请输入短信验证码')
  if (!gateway && !Capacitor.isNativePlatform()) return void (message.value = '请在手机 App 内登录')
  message.value = ''
  pending.value = mode
  try {
    if (mode === 'sms') {
      if (gateway) await api('auth/sms',{mobile:mobile.value})
      else await sendCode(mobile.value)
      sent.value = true
      const until = Date.now() + 60000
      countdown(until)
      if (!gateway) await SecureStorage.setItem('smsUntil', String(until))
      codeInput.value?.focus()
    } else {
      reveal.value = false
      let deviceId = gateway ? '' : await SecureStorage.getItem('deviceId')
      if (!gateway && !deviceId) {
        deviceId = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')
        await SecureStorage.setItem('deviceId', deviceId)
      }
      const encrypted = byPassword.value ? await encryptLogin(deviceId ?? '') : undefined
      passphrase.value = ''
      const phone = mobile.value
      if (gateway) {
        const account = await api<WebSession>('auth/login',{mobile:phone,...(encrypted ?? {vercode:code.value})})
        await bindPinOwner(phone,account.expiresAt)
        emit('signedIn',account)
        return
      }
      if (!deviceId) throw new ApiError('无法获取设备标识')
      const session = await vehicleSession(await login(phone, encrypted ?? code.value, deviceId))
      await bindPinOwner(phone,session.expiresAt)
      await SecureStorage.setItem('session', JSON.stringify(session))
      emit('signedIn', session)
    }
  } catch (error) {
    message.value = error instanceof ApiError ? error.message : '无法使用安全存储，请检查设备后重试'
  } finally {
    passphrase.value = ''
    pending.value = ''
  }
}
</script>

<template>
  <main v-if="route.name === 'register' || route.name === 'reset'" class="subpage stack gap16">
    <section class="glass panel stack gap16">
      <h2>{{ route.name === 'register' ? '使用长安汽车官方账号' : '找回长安账号密码' }}</h2>
      <p class="body-md">{{ route.name === 'register' ? '在长安汽车 App 的登录或注册页，使用购车预留或接收车辆分享的手机号，按提示完成验证。' : '在长安汽车 App 使用原手机号验证身份并找回密码。首次设置密码，请用验证码登录后进入账号安全设置。' }}</p>
      <p class="body-sm muted">{{ route.name === 'register' ? '如果用验证码已经能看到车辆，沿用原账号即可，无需重复注册。' : '登录密码和车控 PIN 用途不同。没有密码也可以继续用验证码登录。' }}</p>
      <OfficialApp />
    </section>
    <section class="glass card stack gap12">
      <h2>返回逸动云控</h2>
      <p v-if="route.name === 'register'" class="body-md muted">用同一手机号登录后，系统会查询这个账号已绑定和获授权的车辆。注册新账号不会自动绑定车辆。</p>
      <button v-if="!preview" type="button" class="primary" @click="router.replace('/login/pass')">去密码登录 <ArrowRight :size="17" /></button>
      <button type="button" class="link" @click="router.replace('/login')">{{ preview ? '返回体验登录' : '使用验证码登录' }}</button>
    </section>
  </main>
  <form v-else class="login" @submit.prevent="submit('login')">
    <div v-if="!preview" class="pill segment row gap4 label-md" role="tablist">
      <button v-for="tab in ['login','pass']" :key="tab" type="button" role="tab" class="chip" :aria-selected="route.name === tab" :disabled="!!pending" @click="router.replace({name:tab})">{{ tab === 'pass' ? '账号密码登录' : '验证码登录' }}</button>
    </div>
    <section class="glass panel stack gap12">
    <div class="stack gap4"><span class="label-sm">车主手机号</span>
    <label class="field">
      <strong>+86</strong>
      <input v-model.trim="mobile" type="tel" inputmode="numeric" :autocomplete="byPassword ? 'username' : 'tel-national'" maxlength="11"
        placeholder="请输入手机号" aria-label="手机号" :readonly="preview || !!pending" @input="passphrase = code = message = ''; sent = reveal = false" />
    </label></div>
    <div v-if="byPassword" class="stack gap4">
      <span class="label-sm">登录密码</span>
      <div class="field">
      <input v-model="passphrase" :type="reveal ? 'text' : 'password'" aria-label="账号密码" autocomplete="current-password"
        placeholder="请输入长安账号密码" :readonly="!!pending" @input="message = ''" />
      <button class="row" type="button" :aria-label="reveal ? '隐藏密码' : '显示密码'" :disabled="!!pending" @click="reveal = !reveal">
        <component :is="reveal ? EyeOff : Eye" :size="19" />
      </button>
    </div>
    </div>
    <div v-else-if="!demo" class="stack gap4"><span class="label-sm">短信验证码</span>
      <div class="row gap8 sms"><div class="field">
      <input ref="codeInput" v-model.trim="code" inputmode="numeric" autocomplete="one-time-code" maxlength="8"
        placeholder="请输入验证码" aria-label="验证码" :readonly="preview || !!pending" @input="message = ''" />
      </div><button class="glass label-sm" type="button" :disabled="!!pending || remaining > 0" @click="submit('sms')">
        {{ pending === 'sms' ? '发送中…' : remaining ? `${remaining}s 后重发` : '获取验证码' }}
      </button>
    </div>
    </div>
    <div v-if="message || (!byPassword && remaining && sent && !code) || (notice && !mobile)" class="feedback" role="status">
      <span v-if="message">{{ message }}</span>
      <span v-else-if="!byPassword && remaining && sent && !code" class="sent">验证码已发送，请查收短信</span>
      <span v-else-if="notice && !mobile">{{ notice }}</span>
    </div>
    <button class="primary" :disabled="!!pending" :aria-busy="pending === 'login'">登录</button>
    </section>
  </form>
</template>

<style scoped>
.sms .field { flex:1; min-width:0; }
.sms button { border-radius:12px; padding:14px 12px; }
.login .primary { height:44px; font-size:14px; }
</style>
