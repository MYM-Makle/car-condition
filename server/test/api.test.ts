import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from '../src/api.js'

const http = globalThis.fetch
async function local(demo: boolean) {
  const app = await createApp(demo)
  await app.listen(0,'127.0.0.1')
  const base = await app.getUrl()
  let cookie = ''
  async function call(path: string, body?: object) {
    const response = await http(`${base}/api/${path}`, { method:body?'POST':'GET',
      headers:{ cookie, 'X-Eado-Client':'mobile', 'Content-Type':'application/json' },body:body && JSON.stringify(body) })
    const set = response.headers.get('set-cookie')
    if (set) {
      assert.ok(set.includes('HttpOnly') && set.includes('SameSite=Strict'))
      cookie = set.split(';')[0]
    }
    return response
  }
  return { app, call }
}

test('本机模拟联调，登录、车辆归属、各查询入口及退出',async () => {
  const {app,call} = await local(true)
  globalThis.fetch = async () => { throw Error('Unexpected upstream') }
  try {
    assert.equal((await call('vehicles')).status,401)
    assert.equal((await call('auth/sms',{})).status,403)
    const signed = await (await call('auth/login',{})).json()
    assert.deepEqual(Object.keys(signed).sort(),['demo','expiresAt'])
    assert.equal((await (await call('vehicles')).json()).length,2)
    assert.equal((await call('vehicles/foreign/condition')).status,403)
    assert.equal((await call('vehicles/foreign/keyShares')).status,403)
    assert.equal((await (await call('vehicles/fuel/keyShares')).json()).length,2)
    assert.deepEqual(await (await call('vehicles/ev/keyShares')).json(),[])
    assert.equal((await (await call('vehicles/fuel/history')).json())[0].mileage,35000)
    assert.equal((await call('trips/fuel/detail')).status,400)
    assert.equal((await call('trips/fuel?date=no')).status,400)
    for (const path of ['vehicles/fuel/condition','vehicles/ev/balance','vehicles/fuel/permissions','vehicles/fuel/location',
      'vehicles/fuel/inspection','vehicles/fuel/catalog','vehicles/fuel/shareHistory',
      'trips/fuel','trips/fuel/detail?id=1','diagnosis/fuel','diagnosis/fuel/details?id=2','vehicles/fuel/pressure',
      'reports/ev/day','reports/fuel/month','reports/fuel/trend','vehicles/ev/history','vehicles/ev/maintenance',
      'vehicles/fuel/messages','vehicles/fuel/media','vehicles/fuel/shares','vehicles/fuel/detail']) {
      const response = await call(path)
      assert.equal(response.status,200,path)
      assert.ok(await response.json())
    }
    const simulated = await (await call('vehicles/fuel/simulation',{trunk:true})).json()
    assert.equal(simulated.simulated,true)
    assert.equal((await (await call('vehicles/fuel/condition')).json()).trunk,true)
    assert.equal((await (await call('vehicles/ev/condition')).json()).trunk,false)
    assert.equal((await call('vehicles/fuel/simulation',{doors:true})).status,400)
    assert.equal((await call('vehicles/fuel/violations',{})).status,200)
    await call('auth/logout',{})
    assert.equal((await call('vehicles')).status,401)
  } finally { globalThis.fetch = http; await app.close() }
})

test('查询版调用隔离的上游响应，保持只读兼容顺序，过期清除会话',async () => {
  const {app,call} = await local(false)
  const paths:string[] = []
  const results:unknown[] = [null,{access_token:'synthetic',expires_in:60},{token:'local-vehicle'},[{carId:7,carName:'样车'}],40005,40005,{fuelMiles:0},
    40005,{lng:104,lat:30,mapType:'GCJ02'},[{checkId:1,normalCount:48}],{checkItems:[{name:'制动',result:'正常'}]},46000]
  globalThis.fetch = async (input,init) => {
    const url = new URL(String(input))
    paths.push(`${init?.method} ${url.pathname}`)
    const data = results.shift()
    return Response.json(typeof data === 'number' ? {code:data} : {code:0,data})
  }
  try {
    assert.equal((await call('auth/login',{})).status,400)
    const mobile = '13'+'0'.repeat(9)
    assert.equal((await call('auth/sms',{mobile})).status,200)
    assert.equal((await call('auth/sms',{mobile})).status,429)
    const info = await (await call('auth/login',{mobile,vercode:'000000'})).json()
    assert.deepEqual(Object.keys(info).sort(),['demo','expiresAt'])
    assert.equal((await call('vehicles')).status,200)
    assert.equal((await call('vehicles/7/simulation',{trunk:true})).status,403)
    assert.equal((await call('vehicles/7/violations',{})).status,400)
    assert.equal((await (await call('vehicles/7/condition')).json()).fuelRange,0)
    assert.equal((await (await call('vehicles/7/location')).json()).coordinate,'gaode')
    assert.equal((await (await call('diagnosis/7')).json())[0].normal,48)
    assert.equal((await (await call('diagnosis/7/details?id=1')).json())[0].title,'制动')
    assert.equal((await call('vehicles/7/balance')).status,401)
    assert.equal((await call('vehicles')).status,401)
    assert.deepEqual(paths,['POST /app2/api/user/login/code','POST /app2/api/oauth2login/token/stageOne','GET /app2/api/v2/user/info','GET /app2/api/v3/user/cars-by-brand-codes',
      'GET /app2/api/car/data','POST /app2/api/car/data','POST /appserver/api/index/getCarData','GET /app2/api/car/location',
      'POST /appserver/api/cardata/getCarLocation','POST /dg/app/api/check/list','POST /dg/app/api/check/details','GET /app2/api/mall/digital/balance'])
  } finally { globalThis.fetch = http; await app.close() }
})

test('密码登录只接受密文，单次提交并共用车辆会话',async () => {
  const {app,call} = await local(false)
  const calls:URL[] = []
  const publicKey = 'A'.repeat(216), mobile = '13'+'0'.repeat(9)
  const ciphertext = Buffer.alloc(128,255).toString('base64')
  const results = [{publicKey,enKeyId:'42'},{access_token:'local',expires_in:300},{token:'vehicle-session'},[]]
  globalThis.fetch = async input => {
    calls.push(new URL(String(input)))
    return Response.json({code:0,data:results.shift()})
  }
  try {
    assert.equal((await call('auth/login',{mobile,ciphertext:'not-valid',enKeyId:'42'})).status,400)
    const key = await (await call('auth/login-key',{mobile})).json()
    assert.equal(key.enKeyId,'42')
    const info = await (await call('auth/login',{mobile,ciphertext,enKeyId:key.enKeyId})).json()
    assert.deepEqual(Object.keys(info).sort(),['demo','expiresAt'])
    assert.equal((await call('vehicles')).status,200)
    assert.equal(calls[0].pathname,'/app2/api/security/key')
    assert.equal(calls[0].searchParams.get('mobile'),mobile)
    assert.equal(calls[1].pathname,'/app2/api/oauth2login/token/stageOne')
    assert.equal(calls[1].searchParams.get('password'),ciphertext)
    assert.equal(calls[1].searchParams.has('vercode'),false)
    assert.equal(calls[3].searchParams.get('token'),'vehicle-session')
    assert.equal(calls.length,4)
  } finally {globalThis.fetch = http; await app.close()}
})
