import assert from 'node:assert/strict'
import { afterEach, test } from 'node:test'
import { getCondition, getVehicles, login, parseCondition, sendCode } from '../src/changan.ts'

const session = { token: 'TEST_ONLY', deviceId: 'DEVICE', expiresAt: Date.now() + 3600000 }
const car = { id: 'CAR', name: '测试车辆', plate: '', trim: '', isNev: false }
const original = globalThis.fetch
const calls: { path: string; params: URLSearchParams; headers: Headers; body: unknown }[] = []
const responses: Response[] = []

function reply(code: number | string, data: unknown = null, status = 200) {
  responses.push(Response.json({ code, data }, { status }))
}

globalThis.fetch = async (input, init) => {
  const { origin, pathname, searchParams } = new URL(String(input))
  assert.equal(origin, 'https://m.iov.changan.com.cn')
  calls.push({ path: `${init?.method} ${pathname}`, params: searchParams, headers: new Headers(init?.headers), body: init?.body })
  const next = responses.shift()
  if (!next) throw new Error('offline')
  return next
}
afterEach(() => {
  calls.length = responses.length = 0
})
test.after(() => { globalThis.fetch = original })

test('短信登录、车辆列表和车况查询遵循文档约定', async () => {
  reply(0)
  reply('0', { access_token: 'TEST_ONLY', expires_in: '3600', result_code: '0' })
  reply(0, [{ carId: 42, seriesName: '逸动', licensePlate: '渝A00000' }])
  reply(0, { fuelMiles: 0, lockStatus: '1', doorStatus: 0 })
  await sendCode('PHONE')
  const user = await login('PHONE', 'SMS_CODE', 'DEVICE')
  const [vehicle] = await getVehicles(user)
  const result = await getCondition(user, vehicle)
  assert.deepEqual(calls.map(r => r.path), [
    'POST /app2/api/user/login/code', 'POST /app2/api/oauth2login/token/stageOne',
    'GET /app2/api/v3/user/cars-by-brand-codes', 'GET /app2/api/car/data',
  ])
  assert.equal(calls[0].params.get('mobile'), 'PHONE')
  assert.equal(calls[1].params.get('vercode'), 'SMS_CODE')
  assert.equal(calls[1].body, '{}')
  assert.equal(calls[2].params.get('brandCodes'), 'CHANGAN,CaNewEnergy,CHANGAN_EV')
  assert.equal(calls[2].headers.get('vcs-app-id'), 'uni')
  assert.equal(calls[3].headers.get('X-VCS-User-Token'), user.token)
  assert.deepEqual(Object.fromEntries(calls[3].params), { carId: '42', keys: '*', token: user.token, deviceId: 'DEVICE', isNev: '0' })
  assert.equal(vehicle.plate, '渝A · ***00')
  assert.equal(result.fuelRange, 0)
  assert.equal(result.locked, true)
  assert.equal(result.doors, false)
  assert.equal(result.windows, null)
})

test('车模使用完整车牌，列表保持脱敏，缺失或脱敏号码不绘制', async () => {
  reply(0, [
    { carId: 1, plateNumber: '渝a · 12345' },
    { carId: 2, plateNumber: '渝A***82', licensePlate: '渝AD12382' },
    { carId: 3, licensePlate: '渝A***45' },
    { carId: 4 },
  ])
  const list = await getVehicles(session)
  assert.deepEqual(list.map(car => car.modelPlate), ['渝A12345', '渝AD12382', undefined, undefined])
  assert.equal(list[0].plate, '渝A · ***45')
})

test('只在 40005 后按顺序切换，备用接口使用对应参数', async () => {
  reply('40005')
  reply(40005)
  reply(0, { totalOdometer: '420', remainedOilMile: 367, lfTyrePressure: 234, driverDoor: 1, driverWindow: 0 })
  const result = await getCondition(session, car)
  assert.deepEqual(calls.map(r => r.path), ['GET /app2/api/car/data', 'POST /app2/api/car/data', 'POST /appserver/api/index/getCarData'])
  assert.equal(calls[2].params.has('keys'), false)
  assert.equal(calls[2].params.get('carId'), car.id)
  assert.equal(result.mileage, 420)
  assert.equal(result.fuelRange, 367)
  assert.equal(result.doors, true)
  assert.equal(result.windows, null)
  assert.deepEqual(result.tires, [234, null, null, null])
})

test('MQTT 只取车况分组，保留零值，忽略未知状态', async () => {
  reply(40005)
  reply(0, { serviceConditionList: [
    { serviceCode: 'other', serviceDetailList: [{ realTimeCarCondition: { attrCode: 'totalMileage', value: 5 } }] },
    { serviceCode: 'car_condition', serviceDetailList: [
      { realTimeCarCondition: [{ attrCode: 'batteryPercent', attrValue: 0 }, { attrCode: 'evMiles', value: 125 }] },
      { realTimeCarCondition: { attrCode: 'lockStatus', attrValue: 99 } },
    ] },
  ] })
  const data = await getCondition(session, { ...car, isNev: true })
  assert.equal(calls.length, 2)
  assert.equal(calls[1].params.get('isNev'), '1')
  assert.equal(data.mileage, null)
  assert.equal(data.locked, null)
  assert.equal(data.battery, 0)
  assert.equal(data.electricRange, 125)
})

test('会话过期、互踢、网络异常、服务异常都不跨接口重试', async () => {
  await assert.rejects(getVehicles({ ...session, expiresAt: 0 }), { code: '2' })
  assert.equal(calls.length, 0)
  for (const code of [2, 46000, 1005, 1314]) {
    reply(code)
    await assert.rejects(getCondition(session, car), { code: String(code) })
  }
  reply(40005, null, 500)
  await assert.rejects(getCondition(session, car), /服务暂不可用/)
  await assert.rejects(getCondition(session, car), /检查网络/)
  assert.equal(calls.length, 6)
})

test('区分空列表、非法结构和缺失车况', async () => {
  reply(0, {})
  await assert.rejects(login('PHONE', 'SMS_CODE', 'DEVICE'), /登录失败/)
  reply(0, { list: [] })
  assert.deepEqual(await getVehicles(session), [])
  reply(0, [{ carId: null }])
  await assert.rejects(getVehicles(session), /车辆编号/)
  assert.throws(() => parseCondition({ serviceConditionList: [] }), /车况/)
  assert.throws(() => parseCondition({ temperature: '', batteryPercent: null }), /车况/)
  assert.deepEqual(parseCondition({ tirePressure: [231, '232', null, 0] }).tires, [231, 232, null, 0])
})
