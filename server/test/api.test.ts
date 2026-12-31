import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createApp } from '../src/api.js'
import { existsSync, mkdtempSync, readFileSync, rmdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { persistSessions, restoreSessions } from '../src/sessions.js'

const http = globalThis.fetch
async function local(demo: boolean, file = '', cookie = '') {
  const app = await createApp(demo,file)
  await app.listen(0,'127.0.0.1')
  const base = await app.getUrl()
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
  return { app, call, get cookie() { return cookie } }
}

test('Windows H5 会话加密、重启恢复、隔离、失效与退出',{skip:process.platform!=='win32'},async () => {
  const directory = mkdtempSync(join(tmpdir(),'eado-session-test-'))
  const file = join(directory,'test.dpapi')
  let service = await local(false,file)
  const replies = [{access_token:'fixture',expires_in:300},{token:'fixture-private-session'},[{carId:7,carName:'样车'}]]
  globalThis.fetch = async () => Response.json({code:0,data:replies.shift()})
  try {
    assert.equal((await service.call('auth/login',{mobile:'13'+'0'.repeat(9),vercode:'000000'})).status,200)
    const cookie = service.cookie
    const encrypted = readFileSync(file)
    assert.ok(!encrypted.includes('fixture-private-session') && !encrypted.includes(cookie.split('=')[1]))
    await service.app.close()
    service = await local(false,file)
    assert.equal((await service.call('vehicles')).status,401)
    await service.app.close()
    service = await local(false,file,cookie)
    assert.equal((await service.call('vehicles')).status,200)
    const saved = restoreSessions(file)
    assert.equal(saved.length,1)
    assert.equal((await service.call('auth/logout',{})).status,200)
    assert.equal(existsSync(file),false)
    await service.app.close()
    service = await local(false,file,cookie)
    assert.equal((await service.call('vehicles')).status,401)
    saved[0][1].expiresAt = Date.now()-1
    persistSessions(file,saved)
    assert.deepEqual(restoreSessions(file),[])
    assert.equal(existsSync(file),false)
  } finally {
    globalThis.fetch = http
    await service.app.close()
    rmSync(file,{force:true})
    rmdirSync(directory)
  }
})

test('备车与车型查询限制在当前账号车辆',async () => {
  const {app,call} = await local(true)
  try {
    await call('auth/login',{})
    await call('vehicles')
    for (const name of ['protocol','functions','tracking','reportStatus','plans','planHistory','myRank','rankings']) {
      assert.equal((await call('vehicles/foreign/'+name)).status,403)
      assert.equal((await call('vehicles/fuel/'+name)).status,200)
    }
    assert.equal((await call('vehicles/fuel/plan')).status,400)
    assert.equal((await call('vehicles/fuel/planStatus')).status,400)
  } finally { await app.close() }
})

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

test('模拟车窗和天窗指令按车辆保存，拒绝未知指令',async () => {
  const {app,call} = await local(true)
  try {
    await call('auth/login',{})
    await call('vehicles')
    await call('vehicles/fuel/condition')
    const path = 'vehicles/fuel/simulation'
    assert.equal((await call(path,{command:'unknown'})).status,400)
    assert.equal((await call(path,{command:'OpenWindow',locked:false})).status,400)
    assert.equal((await call('vehicles/foreign/simulation',{command:'OpenWindow'})).status,403)
    for (const [command,open,slit,roof] of [
      ['OpenWindow',true,false,false],['WindowSlit',true,true,false],['OpenDormer',true,true,true],
      ['CloseWindow',false,false,true],['CloseDormer',false,false,false],
    ] as const) {
      const result = await (await call(path,{command})).json()
      assert.equal(result.command,command)
      assert.equal(result.simulated,true)
      const state = await (await call('vehicles/fuel/condition')).json()
      assert.deepEqual(state.windowSides,Array(4).fill(open))
      assert.deepEqual([state.windows,state.simulatedSlit,state.sunroof],[open,slit,roof])
    }
  } finally { await app.close() }
})

test('门锁、发动机和后备箱六项操作独立更新，模拟服务拒绝实车请求',async () => {
  const {app,call} = await local(true)
  try {
    await call('auth/login',{})
    await call('vehicles')
    await call('vehicles/fuel/condition')
    const path = 'vehicles/fuel/'
    for (const [command,locked,engine,trunk] of [
      ['UnLockDoor',false,false,false],['LockDoor',true,false,false],
      ['OpenEngine',true,true,false],['CloseEngine',true,false,false],
      ['OpenTrunk',true,false,true],['CloseTrunk',true,false,false],
    ] as const) {
      assert.equal((await call(path+'window-key',{command})).status,403)
      const result = await (await call(path+'simulation',{command})).json()
      assert.equal(result.command,command)
      const state = result.condition
      assert.deepEqual([state.locked,state.engine,state.trunk],[locked,engine,trunk])
    }
  } finally { await app.close() }
})

test('TLV 空调绑定本次计划与目标温度，拒绝修改及复用确认',async () => {
  const {app,call} = await local(false)
  const command = 'TLVAir:save:12:26:25:1'
  const ciphertext = Buffer.alloc(128,1).toString('base64')
  const replies = [{access_token:'fixture',expires_in:300},{token:'fixture'},[{carId:7,carName:'样车'}],'A'.repeat(216)]
  globalThis.fetch = async () => Response.json({code:0,data:replies.shift()})
  try {
    await call('auth/login',{mobile:'13'+'0'.repeat(9),vercode:'000000'})
    await call('vehicles')
    assert.equal((await call('vehicles/7/window-key',{command:'TLVAir:save:12:26:99:1'})).status,400)
    assert.equal((await call('vehicles/7/window-key',{command})).status,200)
    assert.equal((await call('vehicles/7/window-control',{command:'TLVAir:start:12:26:26:1',ciphertext})).status,403)
    assert.equal((await call('vehicles/7/window-control',{command,ciphertext})).status,403)
  } finally { globalThis.fetch = http; await app.close() }
})

test('实车窗口仅允许本次确认的车辆与指令，等待车端回执，不重复下发',async () => {
  const {app,call} = await local(false)
  const ciphertext = Buffer.alloc(128,255).toString('base64')
  const replies = [{access_token:'fixture',expires_in:300},{token:'fixture'},[{carId:7,carName:'样车'}],
    'A'.repeat(216),'synthetic-proof',{taskId:'task'},{handleStatus:'Completed',handleCode:0}]
  const calls:{url:URL;body:URLSearchParams}[] = []
  globalThis.fetch = async (input,init) => {
    calls.push({url:new URL(String(input)),body:new URLSearchParams(String(init?.body))})
    return Response.json({code:0,data:replies.shift()})
  }
  const command = 'WindowSlit'
  const target = 'vehicles/7/window-control'
  try {
    assert.equal((await call(target,{command,ciphertext})).status,401)
    await call('auth/login',{mobile:'13'+'0'.repeat(9),vercode:'000000'})
    await call('vehicles')
    assert.equal((await call('vehicles/foreign/window-key',{command})).status,403)
    assert.equal((await call('vehicles/7/window-key',{command:'unknown'})).status,400)
    assert.equal((await call(target,{command,ciphertext})).status,403)
    assert.equal((await call('vehicles/7/window-key',{command})).status,200)
    assert.equal((await call(target,{command,ciphertext:'invalid'})).status,400)
    assert.deepEqual(await (await call(target,{command,ciphertext})).json(),{completed:true})
    assert.equal((await call(target,{command,ciphertext})).status,403)
    assert.deepEqual(calls.slice(4).map(item=>item.url.pathname),['/app2/api/control/createPinVerifyCode','/app2/api/control/execute','/api/car/getControlInfoByTaskId'])
    assert.equal(calls[5].body.get('pin'),ciphertext)
    assert.equal(calls[5].body.get('pinVerifyCode'),'synthetic-proof')
    assert.equal(calls[5].body.get('cmd'),command)
    assert.equal(calls[5].url.searchParams.has('pin'),false)
    assert.equal(calls[6].body.get('taskId'),'task')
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
    assert.deepEqual(Object.keys(info).sort(),['demo','expiresAt','loginDiagnostics'])
    assert.equal(info.loginDiagnostics.reason,'未取得有效的 refresh_token、client_id')
    assert.equal((await call('vehicles')).status,200)
    assert.equal((await call('vehicles/7/simulation',{command:'OpenWindow'})).status,403)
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

test('Windows H5 访问令牌到期后重启可续期，轮换结果加密落盘',{skip:process.platform!=='win32'},async () => {
  const directory = mkdtempSync(join(tmpdir(),'eado-renew-test-'))
  const file = join(directory,'test.dpapi')
  let service = await local(false,file)
  const replies = [{access_token:'fixture',expires_in:60,refresh_token:'original',client_id:'fixture-app'},
    {token:'vehicle-session'}, {access_token:'renewed',expires_in:600,refresh_token:'rotated'}, []]
  globalThis.fetch = async () => Response.json({code:0,data:replies.shift()})
  try {
    const info = await (await service.call('auth/login',{mobile:'13'+'0'.repeat(9),vercode:'000000'})).json()
    assert.deepEqual(Object.keys(info).sort(),['demo','expiresAt','loginDiagnostics','renewable'])
    assert.equal(info.loginDiagnostics.reason,'')
    const cookie = service.cookie
    await service.app.close()
    const saved = restoreSessions(file)
    saved[0][1].accessExpiresAt = Date.now()-1
    persistSessions(file,saved)
    service = await local(false,file,cookie)
    assert.deepEqual(await (await service.call('auth/session')).json(),info)
    assert.equal((await service.call('vehicles')).status,200)
    const restored = restoreSessions(file)[0][1]
    assert.equal(restored.token,'renewed')
    assert.equal(restored.refreshToken,'rotated')
    assert.equal(restored.expiresAt,info.expiresAt)
    assert.equal(readFileSync(file).includes('rotated'),false)
    assert.equal(replies.length,0)
  } finally {
    globalThis.fetch = http
    await service.app.close()
    rmSync(file,{force:true})
    rmdirSync(directory)
  }
})

test('短信登录透传上游错误码和原文，不返回其他响应字段',async () => {
  const {app,call} = await local(false)
  const message = 'Login failed (11)！请在 30 分钟后重试。'
  globalThis.fetch = async () => Response.json({code:11,message,data:{private:'fixture'}})
  try {
    const response = await call('auth/login',{mobile:'13'+'0'.repeat(9),vercode:'000000'})
    assert.deepEqual(await response.json(),{code:'11',message})
  } finally {globalThis.fetch = http; await app.close()}
})

test('停用密码登录后拒绝密文和公钥请求',async () => {
  const {app,call} = await local(false)
  const mobile = '13'+'0'.repeat(9)
  let requests = 0
  globalThis.fetch = async () => { requests++; throw new Error('unexpected') }
  try {
    assert.equal((await call('auth/login-key',{mobile})).status,404)
    assert.equal((await call('auth/login',{mobile,ciphertext:Buffer.alloc(128).toString('base64'),enKeyId:'42'})).status,400)
    assert.equal(requests,0)
  } finally {globalThis.fetch = http; await app.close()}
})
