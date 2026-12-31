<script setup lang="ts">
import { ChevronRight, CarFront, Check, LogOut } from '@lucide/vue'
import { useRoute } from 'vue-router'
import type { Vehicle } from './changan.ts'
import OfficialApp from './OfficialApp.vue'
import { ref } from 'vue'
import { forgetPin } from './windowPin.ts'

const clearResult = ref('')
async function clearWindowPin() {
  try {
    await forgetPin()
    clearResult.value = '已清除车控码，下次需手动输入'
  } catch { clearResult.value = '清除失败，请重试' }
}

defineProps<{ vehicles:Vehicle[]; current?:Vehicle; loading:boolean; error:string; demo:boolean }>()
const emit = defineEmits<{ select:[Vehicle]; refresh:[]; logout:[] }>()
const route = useRoute()
</script>

<template>
  <main v-if="route.name === 'linkVehicle'" class="subpage stack gap16">
    <section class="glass panel stack gap16">
      <h2>车主绑定</h2>
      <p class="body-md muted">在长安汽车 App 登录同一账号，按提示添加车辆、完成车主认证并开通车联网服务。</p>
      <h2>接收他人分享</h2>
      <p class="body-md muted">请车主向你的登录手机号分享车辆，按官方提示接受授权。仅收到蓝牙钥匙时，可能没有车况查询权限。</p>
      <OfficialApp />
    </section>
    <p v-if="error" class="failure" role="alert">{{ error }}</p>
    <p v-else-if="!loading && !vehicles.length" class="body-sm muted">当前账号暂无可用车辆。完成官方绑定后，请刷新列表。</p>
    <button class="primary" :disabled="loading" @click="emit('refresh')">{{ loading ? '正在刷新…' : '已完成，刷新车辆列表' }}</button>
  </main>
  <main v-else-if="route.name === 'security'" class="subpage stack gap16">
    <section v-if="!demo" class="glass panel stack gap12">
      <h2>本机车控码</h2>
      <p class="body-md muted" role="status">{{ clearResult || '记住后，本机当前登录可直接控车，无需指纹。仅保留最近保存的一辆车，退出登录时清除。' }}</p>
      <button type="button" class="primary" @click="clearWindowPin">清除已保存的车控码</button>
    </section>
    <section class="glass panel stack gap16">
      <h2>修改登录密码</h2>
      <p class="body-md muted">在长安汽车 App 的账号安全设置中验证身份并修改密码。</p>
      <h2>忘记密码？</h2>
      <p class="body-md muted">使用原手机号在长安汽车 App 找回密码，再返回这里登录。</p>
      <OfficialApp />
    </section>
    <button v-if="!demo" class="link" @click="emit('logout')">退出当前账号，去密码登录</button>
  </main>
  <main v-else class="subpage">
    <div class="glass card">
      <div class="between gap8"><h2>可用车辆 · {{ vehicles.length }}</h2><button class="accent label-md" :disabled="loading" @click="emit('refresh')">{{ loading ? '更新中…' : '刷新车辆列表' }}</button></div>
      <p v-if="error" class="failure">{{ error }}</p>
      <div v-if="!vehicles.length && !loading && !error" class="empty gap12">
        <CarFront :size="32" /><b>当前账号暂无可用车辆</b>
        <p class="body-sm">请核对登录手机号，或在长安汽车 App 完成车辆绑定或接受分享。</p>
      </div>
      <button v-for="car in vehicles" :key="car.id" class="vehicle" :aria-pressed="current?.id === car.id" :disabled="loading" @click="emit('select',car)">
        <CarFront /><span>{{ car.name }}<small>{{ car.plate }} {{ car.trim }}</small></span>
        <Check v-if="current?.id === car.id" :size="19" />
      </button>
    </div>
    <section v-if="current" class="glass card grid2 gap12 label-md" aria-label="车辆信息">
      <RouterLink to="/records/detail">车辆详情</RouterLink><RouterLink to="/records/permissions">车辆权限</RouterLink>
      <RouterLink to="/records/messages">账号消息</RouterLink><RouterLink to="/records/media">历史照片</RouterLink>
      <RouterLink v-if="!demo" to="/account/security">修改或找回密码</RouterLink>
    </section>
    <RouterLink v-if="!demo" class="link row" to="/vehicles/link">绑定或接收车辆<ChevronRight class="inline-arrow" :size="14" /></RouterLink>
    <button class="logout" @click="emit('logout')"><LogOut :size="17" />退出登录</button>
  </main>
</template>

<style scoped>
.empty { text-align: center; }
a.link { display: flex; justify-content: center; }
</style>
