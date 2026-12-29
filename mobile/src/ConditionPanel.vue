<script setup lang="ts">
import { computed } from 'vue'
import {
  Battery, Car, CircleGauge, DoorOpen, Fan, Fuel, Lightbulb, LockKeyhole, LockKeyholeOpen, PanelTop,
  Power, RectangleHorizontal, Thermometer, Zap,
} from '@lucide/vue'
import type { Condition } from './changan.ts'

const props = defineProps<{ data: Condition; isNev: boolean; estimatedFuel: number | null; level?: number | null }>()
const electric = computed(() => props.data.electricRange !== null && (props.isNev || props.data.fuelRange === null))
const states = computed(() => {
  const d = props.data
  return [
    { name: '车锁', icon: d.locked === false ? LockKeyholeOpen : LockKeyhole, value: d.locked, on: '已上锁', off: '未上锁', alert: d.locked === false },
    { name: '车门', icon: DoorOpen, value: d.doors, alert: d.doors },
    { name: '车窗', icon: PanelTop, value: d.windows, alert: d.windows },
    { name: '天窗', icon: RectangleHorizontal, value: d.sunroof, alert: d.sunroof },
    { name: '后备箱', icon: Car, value: d.trunk, alert: d.trunk },
    { name: '发动机', icon: Power, value: d.engine, on: '已启动', off: '已熄火' },
    { name: '空调', icon: Fan, value: d.ac },
    { name: '引擎盖', icon: Car, value: d.hood, alert: d.hood },
    { name: '近光灯', icon: Lightbulb, value: d.headlights },
    { name: '示宽灯', icon: Lightbulb, value: d.positionLights },
    ...(props.isNev ? [{ name:'充电', icon:Zap, value:d.charging }] : []),
  ]
})
</script>

<template>
  <main class="subpage">
  <section class="glass card">
  <div class="metrics">
    <div>
      <span><component :is="electric ? Zap : Fuel" />{{ electric ? '纯电续航' : '燃油续航' }}</span>
      <b>{{ (electric ? data.electricRange : data.fuelRange) ?? '--' }}</b> km
    </div>
    <div><span><CircleGauge />总里程</span><b>{{ data.mileage ?? '--' }}</b> km</div>
    <div v-if="data.battery !== null"><span><Battery />剩余电量</span><b>{{ data.battery }}</b> %</div>
    <div v-else-if="level != null"><span><Fuel />{{ estimatedFuel != null ? '估算油量' : '剩余油量' }}</span><b>{{ level }}</b> %</div>
    <div v-else><span><Thermometer />车内温度</span><b>{{ data.temperature ?? '--' }}</b> ℃</div>
  </div>
  <div class="states">
    <div v-for="item in states" :key="item.name" :class="{ alert: item.alert, missing: item.value === null }">
      <component :is="item.icon" :size="21" />
      <span>{{ item.name }}</span>
      <strong>{{ item.value === null ? '--' : item.value ? item.on ?? '已开启' : item.off ?? '已关闭' }}</strong>
    </div>
  </div>
  <div class="section-title"><h2>四轮胎压</h2><small>kPa</small></div>
  <div class="tires">
    <div v-for="(name, i) in ['左前', '右前', '左后', '右后']" :key="name">
      <span>{{ name }}</span><b>{{ data.tires[i] ?? '--' }}</b>
    </div>
  </div>
  <div v-if="data.voltage !== null" class="detail-line">蓄电池电压 <strong>{{ data.voltage }} V</strong></div>
  <div v-if="estimatedFuel != null" class="detail-line">剩余燃油（月报油耗估算）<strong>约 {{ estimatedFuel.toFixed(1) }} L</strong></div>
  <div v-else-if="data.fuelLiters != null" class="detail-line">剩余燃油 <strong>{{ data.fuelLiters }} L</strong></div>
  <div v-if="(data.battery != null || level != null) && data.temperature != null" class="detail-line">车内温度 <strong>{{ data.temperature }} ℃</strong></div>
  <div v-if="data.electricRange !== null && data.fuelRange !== null" class="detail-line">
    {{ electric ? '燃油续航' : '纯电续航' }} <strong>{{ electric ? data.fuelRange : data.electricRange }} km</strong>
  </div>
  </section>
  </main>
</template>
