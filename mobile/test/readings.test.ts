import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError, controlReceipt, executeVehicleCommand, formatTime, getVehicles, parseCondition, sharedPermissions, vehicleCommands, waitForReceipt } from '../src/changan.ts'
import { climateAction, executeClimate, parsers, readVehicle, type Resource } from '../src/readings.ts'

test('车控码明确错误才要求重新输入，控制器超时不清除车控码',()=>{
  assert.throws(()=>controlReceipt({status:'FAILED',msg:'车控密码错误'},'one'),{code:'PIN_INVALID'})
  assert.throws(()=>controlReceipt({status:'FAILED',msg:'PIN码不正确'},'one'),{code:'PIN_INVALID'})
  assert.throws(()=>controlReceipt({status:'TIMEOUT',msg:'控制器响应超时'},'one'),{code:'CONTROL_FAILED'})
  assert.throws(()=>controlReceipt({status:'FAILED',msg:'车控码验证超时'},'one'),{code:'CONTROL_FAILED'})
})

test('回执短时断网只重查状态，支持迟到回执，30 秒后标记本地超时',async context=>{
  context.mock.timers.enable({apis:['Date','setTimeout'],now:1})
  let calls = 0
  const pending = waitForReceipt('one',async()=>{
    calls++
    if (calls===1) throw new ApiError('断网','NETWORK_ERROR')
    return calls===15 ? {status:'SUCCESS',finish:true} : {status:'PENDING'}
  })
  for(let count=0;count<15;count++) {
    context.mock.timers.tick(count<10?900:2000)
    await new Promise(resolve=>setImmediate(resolve))
  }
  assert.deepEqual(await pending,{completed:true})
  assert.equal(calls,15)
  const timeout = assert.rejects(waitForReceipt('two',async()=>({status:'PENDING'})),{code:'CONTROL_UNKNOWN'})
  context.mock.timers.tick(30000)
  await timeout
})

test('回执区分车端失败、待确认、其他任务和明确成功',()=>{
  assert.throws(()=>controlReceipt({status:'FAILED',msg:'控制器响应超时',errorCode:510},'one'),{code:'CONTROL_FAILED',message:'控制器响应超时（错误码：510）'})
  assert.throws(()=>controlReceipt({handleStatus:'RunFailure',handleMsg:'控制失败'},'one'),/控制失败/)
  assert.throws(()=>controlReceipt({handleStatus:'Completed',handleCode:12,msg:'控制失败',handleStatusDesc:'车门未锁'},'one'),/车门未锁（错误码：12）/)
  assert.throws(()=>controlReceipt({status:'FAILED',msg:'成功'},'one'),/未返回具体原因/)
  assert.equal(controlReceipt({status:'SUCCESS',finish:false},'one'),false)
  assert.equal(controlReceipt({status:'SUCCESS',finish:true,taskId:'other'},'one'),false)
  assert.equal(controlReceipt({handleStatus:'Completed'},'one'),false)
  assert.equal(controlReceipt({status:'PENDING',finish:false},'one'),false)
  assert.equal(controlReceipt({status:'SUCCESS',finish:true},'one'),true)
  assert.equal(controlReceipt({handleStatus:'Completed',handleCode:0},'one'),true)
})

test('回执查询不匹配时仅回退读取，不重复下发后备箱指令',async()=>{
  const original = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const car = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const calls:string[] = []
  const replies = [{code:0,data:'proof'},{code:0,data:{taskId:'one'}},{code:40005},
    {code:0,data:{handleStatus:'RunFailure',handleCode:9,handleMsg:'控制器响应超时'}}]
  globalThis.fetch = async input=>{
    calls.push(new URL(String(input)).pathname)
    return Response.json(replies.shift())
  }
  try {
    await assert.rejects(executeVehicleCommand(session,car,'OpenTrunk',Buffer.alloc(128,1).toString('base64')),{code:'CONTROL_FAILED',message:'控制器响应超时（错误码：9）'})
    assert.deepEqual(calls,['/app2/api/control/createPinVerifyCode','/app2/api/control/execute','/api/car/getControlInfoByTaskId','/api/car/getControlInfo'])
  } finally { globalThis.fetch=original }
})

test('TLV 调温回读、单次执行、拒绝混合计划及未验证操作',async () => {
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const car = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const ciphertext = Buffer.alloc(128,1).toString('base64')
  const plan = (temperature:number) => ({id:12,enable:0,title:'测试',items:[{type:'airConditioner',params:{cmd:'OpenAir',temperature,windPower:'1'}}]})
  const original = globalThis.fetch
  const calls:{path:string;body:string}[] = []
  const replies:unknown[] = ['TLV',[plan(26)]]
  globalThis.fetch = async (input,init) => {
    calls.push({path:new URL(String(input)).pathname,body:String(init?.body)})
    return Response.json({code:0,data:replies.shift()})
  }
  const run = (command:string) => executeClimate(session,car,command,ciphertext,()=>true)
  const save = 'TLVAir:save:12:26:24:1'
  const start = 'TLVAir:start:12:24:24:1'
  try {
    assert.equal(climateAction('TLVAir:start:12:24:25:1'),undefined)
    assert.equal(climateAction('TLVAir:save:12:24:50:1'),undefined)
    await assert.rejects(run(save))
    await readVehicle(session,car,'plans')
    for (const invalid of [{...plan(26),enable:1},{...plan(26),items:[...plan(26).items,{}]},plan(25),{...plan(26),carId:'other'}]) {
      replies.push(invalid)
      await assert.rejects(run(save),/变化/)
    }
    for (const invalid of [false,{},null]) {
      replies.push(plan(26),invalid)
      await assert.rejects(run(save),/验证/)
    }
    assert.ok(!calls.some(call=>call.path.includes('/update/') || call.path.includes('/execute/')))
    replies.push(plan(26),true,{},plan(24))
    assert.equal((await run(save)).completed,true)
    const payload = JSON.parse(calls.find(call=>call.path.endsWith('/update/12'))!.body)
    assert.deepEqual(payload.airConditioning,{acControl:1,airTemperature:240,airWind:1})
    assert.equal(payload.items[0].params.temperature,24)
    assert.equal(payload.enable,0)
    assert.ok(!calls.some(call=>call.path.includes('/execute/')))
    replies.push(plan(24),true,plan(24),{taskId:'test-task'},{handleStatus:'Completed',handleCode:0})
    assert.equal((await run(start)).completed,true)
    const sent = calls.filter(call=>call.path.endsWith('/execute/12'))
    assert.equal(sent.length,1)
    assert.deepEqual(JSON.parse(sent[0].body),{carId:car.id})
  } finally { globalThis.fetch = original }
})

test('车控验证失败、要求短信或无回执时不重发、不报成功',async () => {
  const original = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const car = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const ciphertext = Buffer.alloc(128,255).toString('base64')
  try {
    for (const {command} of vehicleCommands) {
      for (const result of [{code:1,msg:'车控密码错误'},{code:1004},{code:0,data:{}}]) {
        let calls = 0
        globalThis.fetch = async () => Response.json(++calls === 1 ? {code:0,data:'fixture'} : result)
        await assert.rejects(executeVehicleCommand(session,car,command,ciphertext),/密码错误|短信验证|任务编号/)
        assert.equal(calls,2)
      }
    }
  } finally { globalThis.fetch = original }
})

test('协议缺失时仅采信车辆详情，不从备车列表地址推断协议',async () => {
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const car = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const original = globalThis.fetch
  const replies = [{code:0,data:{}},{code:0,data:{carProtocol:'mqtt'}},{code:40005},{code:40005},{code:0,data:{}},{code:0,data:[{tripId:'123'}]},{code:403}]
  globalThis.fetch = async () => Response.json(replies.shift())
  try {
    assert.equal(await readVehicle(session,car,'protocol'),'MQTT')
    assert.equal((await readVehicle(session,car,'plans')).protocol,'')
    await assert.rejects(readVehicle(session,car,'plan',{id:'123'}))
    await assert.rejects(readVehicle(session,car,'protocol'),{code:'403'})
    assert.equal(replies.length,0)
  } finally { globalThis.fetch = original }
})

test('备车计划按协议查询，任务和详情仅限当前会话车辆',async () => {
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const car = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const original = globalThis.fetch
  const calls:string[] = []
  const replies:unknown[] = [{protocolType:'TLV'},[{tripId:123,enable:0,items:[{type:'airConditioner',params:{temperature:26,windPower:'0'}}]}],{airConditioning:{airTemperature:255}},[{taskId:'abc'}],{statusDesc:'处理中'},'MQTT',[]]
  globalThis.fetch = async (input,init) => {
    const url = new URL(String(input))
    calls.push(init?.method+' '+url.pathname+url.search)
    return Response.json({code:0,data:replies.shift()})
  }
  try {
    const plans = await readVehicle(session,car,'plans')
    assert.equal(plans.protocol,'TLV')
    assert.equal(plans.entries[0].enabled,false)
    assert.equal(plans.entries[0].wind,0)
    assert.equal(plans.entries[0].temperature,26)
    await assert.rejects(readVehicle({...session},car,'plan',{id:'123'}))
    await assert.rejects(readVehicle(session,car,'plan',{id:'list'}))
    assert.equal((await readVehicle(session,car,'plan',{id:'123'})).temperature,25.5)
    await readVehicle(session,car,'planHistory')
    await assert.rejects(readVehicle(session,{...car,id:'other'},'planStatus',{id:'abc'}))
    assert.equal(await readVehicle(session,car,'planStatus',{id:'abc'}),'处理中')
    assert.equal((await readVehicle(session,car,'plans')).protocol,'MQTT')
    await assert.rejects(readVehicle(session,car,'planHistory'))
    assert.equal(calls.length,7)
    assert.ok(calls[1].startsWith('GET /app2/api/smart-trip/list?carId=sample'))
    assert.ok(calls[4].includes('execute/status?taskId=abc'))
    assert.ok(calls[6].startsWith('GET /app-apigw/orchestrate/'))
  } finally { globalThis.fetch = original }
})

test('车型配置、轨迹、里程榜与座舱零值，拒绝访问不回退',async () => {
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const car = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const original = globalThis.fetch
  let count = 0
  globalThis.fetch = async (_,init) => {
    count++
    assert.equal(init?.method,'POST')
    assert.deepEqual(JSON.parse(String(init?.body)),{carId:'sample'})
    return Response.json(count===1 ? {code:0,data:['#airBtn','unknown',{code:'engineBtn',support:0}]} : {code:403})
  }
  try {
    assert.deepEqual(await readVehicle(session,car,'functions'),['空调'])
    await assert.rejects(readVehicle(session,car,'functions'),{code:'403'})
    assert.equal(count,2)
  } finally { globalThis.fetch = original }
  assert.equal(parsers.tracking({enable:0}).enabled,false)
  assert.equal(parsers.tracking({}).enabled,null)
  assert.deepEqual(parsers.rankings([{rank:1,mileage:0},{rank:2}]),[{rank:1,km:0}])
  const condition = parseCondition({airConditioning:{acControl:0,airTemperature:245,airWind:0}})
  assert.equal(condition.ac,false)
  assert.equal(condition.acTarget,24.5)
  assert.equal(condition.acFan,0)
})

test('权限解析不把响应状态当作车控权限', () => {
  assert.deepEqual(parsers.permissions({code:0,success:true}),[])
  assert.deepEqual(parsers.permissions(['success']),[])
  assert.deepEqual(parsers.permissions({success:true,data:{perms:[{name:'',code:'car_control'},{code:'car_dg',enabled:0}]}}),['car_control'])
  assert.deepEqual(parsers.permissions({success:true,car_condition:1,car_control:false}),['car_condition'])
  assert.deepEqual(parsers.permissions({permissions:{success:true,lock:true}}),['lock'])
})

test('权限无匹配时只向新版传入收到的授权编号，拒绝访问不重试', async () => {
  const original = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const car = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  sharedPermissions.set(car,{sharedPermId:'incoming',sharePermId:'outgoing'})
  const calls:URL[] = []
  const missing = {code:1,msg:'没有匹配项'}
  const replies = [missing,{code:0,data:{perms:[{code:'car_control'}]}},missing,missing,{code:4}]
  globalThis.fetch = async input => {
    calls.push(new URL(String(input)))
    return Response.json(replies.shift())
  }
  try {
    assert.deepEqual(await readVehicle(session,car,'permissions'),['car_control'])
    assert.equal(calls[0].searchParams.has('sharedPermId'),false)
    assert.equal(calls[1].pathname,'/app2/api/v2/car/perms')
    assert.equal(calls[1].searchParams.get('sharedPermId'),'incoming')
    assert.equal(calls[1].searchParams.has('sharePermId'),false)
    await assert.rejects(readVehicle(session,car,'permissions'),{code:'PERMISSIONS_NOT_FOUND'})
    await assert.rejects(readVehicle(session,car,'permissions'),{code:'403'})
    assert.equal(calls.length,5)
  } finally { globalThis.fetch = original }
})

test('坐标校验、地址降级、未知坐标系不导航', () => {
  assert.throws(() => parsers.location({lat:0,lng:0}),/定位/)
  assert.equal(parsers.location({address:'停车场',lat:99,lng:90}).coords,null)
  assert.equal(parsers.location({location:{latitude:'29',longitude:107}}).coordinate,'')
  assert.equal(parsers.location({location:{latitude:'29',longitude:107}},'GCJ02').coordinate,'gaode')
  assert.equal(parsers.location({location:{lat:29,lng:107,coordType:''},coordinateType:'WGS-84'},'GCJ02').coordinate,'wgs84')
  assert.equal(parsers.location({lat:29,lng:107,mapType:'BD09'},'GCJ02').coordinate,'')
  assert.equal(parsers.location({latitude:'29',longitude:107,coordType:'WGS-84'}).coordinate,'wgs84')
  assert.equal(parsers.trip({pointList:[{lat:0,lng:0},{lat:31,lng:100}]}).points.length,1)
})

test('电量、油量、胎温、里程和余额保留零值', () => {
  assert.equal(formatTime('2026-12-01T01:45:01.050Z'),'2026-12-01 09:45')
  assert.equal(formatTime('2026-12-01 09:45'),'2026-12-01 09:45')
  const condition = parseCondition({fuelPercent:'0',tirePressure:[{pressure:220,temperature:0},230],positionLight:0})
  assert.equal(condition.fuelPercent,0)
  assert.deepEqual(condition.tires,[220,230,null,null])
  assert.deepEqual(condition.tireTemps,[0,null,null,null])
  assert.equal(condition.positionLights,false)
  assert.equal(parsers.month({mileage:0}).distance,0)
  assert.equal(parsers.balance({remainingMB:0}).label,'0 GB')
  assert.throws(() => parsers.balance({unknown:0}),/余额/)
  assert.deepEqual(parsers.messages({records:[]}),[])
  assert.throws(() => parsers.trips({unknown:[]}),/格式/)
})

test('授权违章查询使用城市接口和专用授权参数',async () => {
  const old = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const vehicle = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const calls:URL[] = []
  globalThis.fetch = async input => {
    calls.push(new URL(String(input)))
    return Response.json({code:0,data:calls.length===1?[{cityId:1,cityName:'演示'}]:[]})
  }
  try {
    const cities = await readVehicle(session,vehicle,'cities')
    await readVehicle(session,vehicle,'violations',{cityId:cities[0].id,authorization:'synthetic'})
    assert.equal(calls[0].pathname,'/appserver/api/violation/getCityList')
    assert.equal(calls[1].pathname,'/appserver/api/violation/getCarWarnByAuth')
    assert.equal(calls[1].searchParams.get('cityid'),'1')
    assert.equal(calls[1].searchParams.get('carid'),'sample')
    assert.equal(calls[1].searchParams.has('authcode'),true)
  } finally { globalThis.fetch = old }
})

test('行程详情、诊断编号、权限失败不换路由',async () => {
  const old = globalThis.fetch
  const calls:URL[] = []
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const vehicle = {id:'ev',name:'demo',isNev:true,plate:'',trim:''}
  globalThis.fetch = async input => {
    calls.push(new URL(String(input)))
    if (calls.length === 3) return Response.json({code:40005},{status:403})
    return Response.json({code:0,data:[]})
  }
  try {
    await readVehicle(session,vehicle,'trip',{id:'1',startTime:'08:00',endTime:'09:00'})
    await readVehicle(session,vehicle,'check',{id:'test'})
    assert.equal(calls[0].searchParams.get('startTime'),'08:00')
    assert.equal(calls[0].searchParams.get('isNev'),'1')
    assert.equal(calls[1].searchParams.get('checkId'),'test')
    await assert.rejects(readVehicle(session,vehicle,'location'),/权限/)
    await assert.rejects(readVehicle(session,vehicle,'violations'),/授权/)
    assert.equal(calls.length,3)
  } finally { globalThis.fetch = old }
})

test('只读模块的路径、方法、分页、车型标识及字段裁剪',async () => {
  const old = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const paths: [Resource,string,unknown][] = [
    ['detail','GET /app2/api/car/detail',{carName:'测试车辆'}],
    ['permissions','GET /app2/api/car/perms',{perms:[{name:'查询',enabled:true},{name:'控制',enabled:false}]}],
    ['trips','GET /app2/api/trajectory/list',{records:[{id:3,distance:0}]}],
    ['pressure','GET /dg/app/api/check/pressure-health',[{itemName:'左前轮',isNormal:false}]],
    ['balance','GET /app2/api/mall/digital/balance',{remainingMB:1024}],
    ['day','GET /app2/api/car-report/car-report-day',{distance:15}],
    ['month','GET /app2/api/car-report/car-report-month',{distance:128}],
    ['trend','GET /app2/api/car-report/car-energy-trend',{trendList:[{date:'2026-09-12',avgFuelConsumption:5.9}]}],
    ['maintenance','GET /mt/uc/api/maintenance/next',{remainMileage:300}],
    ['history','GET /mt/uc/api/maintenance/history',{historyList:[]}],
    ['messages','POST /appserver/api/information/pageReceiverInfo',{records:[{title:'消息'}]}],
    ['media','POST /appserver/api/file/getMediaFilesByUserIdAndCarId',[{url:'https://invalid.example/a.jpg'}]],
    ['shares','GET /app2/api/car/users',[{phone:'1'.repeat(11)}]],
  ]
  let route = '',params = new URLSearchParams(),response:unknown = [{ carId:'one',vin:'A'.repeat(17),xGlobalId:'demo' }]
  globalThis.fetch = async (input,init) => {
    const url = new URL(String(input))
    params = url.searchParams
    route = `${init?.method} ${url.pathname}`
    return Response.json({code:0,data:response})
  }
  try {
    const [car] = await getVehicles(session)
    assert.equal(JSON.stringify(car).includes('A'.repeat(17)),false)
    for (const [name,expected,fixture] of paths) {
      response = fixture
      const result = await readVehicle(session,car,name,{date:'2026-09-12',page:'2'})
      assert.equal(route,expected)
      assert.equal(params.get('carId'),name === 'messages' ? null : 'one')
      if (name === 'permissions') assert.deepEqual(result,['查询'])
      if (name === 'trips') assert.equal(params.get('startDate'),'2026-09-01')
      if (name === 'month') assert.equal(params.get('queryMonth'),'202609')
      if (name === 'day') assert.equal(params.get('queryDay'),'20260912')
      if (name === 'trend') assert.equal(params.get('queryType'),'1')
      if (name === 'history') {
        assert.equal(params.get('currentPage'),'2')
        assert.equal(params.get('vin')?.length,17)
        assert.equal(params.get('xGlobalId'),'demo')
      }
      if (name === 'messages') assert.equal(params.get('page'),'2')
      if (name === 'media') assert.equal(JSON.stringify(result).includes('invalid.example'),false)
      if (name === 'shares') assert.equal(JSON.stringify(result).includes('1'.repeat(11)),false)
    }
  } finally { globalThis.fetch = old }
})

test('报告回查空周期，保留真实零值和报告日期，指定周期不回查',async () => {
  const old = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const vehicle = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const queries:URLSearchParams[] = []
  const replies = [{},{igniteCumulativeMileage:0,parkDrivingHour:1.5,fuelAvg:0,drivingScore:82},{},{drivingScoreAvg:90,drivingScoreMax:100,igniteCumulativeMileage:555},{}]
  globalThis.fetch = async input => {
    queries.push(new URL(String(input)).searchParams)
    return Response.json({code:0,data:replies.shift()})
  }
  try {
    const day = await readVehicle(session,vehicle,'day')
    assert.equal(day.date.replaceAll('-',''),queries[1].get('queryDay'))
    assert.notEqual(queries[0].get('queryDay'),queries[1].get('queryDay'))
    assert.deepEqual([day.distance,day.minutes,day.fuel,day.score],[0,90,0,82])
    const month = await readVehicle(session,vehicle,'month')
    assert.equal(month.date.replaceAll('-',''),queries[3].get('queryMonth'))
    assert.deepEqual([month.score,month.maxScore,month.distance],[90,100,555])
    await assert.rejects(readVehicle(session,vehicle,'month',{date:'2025-01-01'}),/所选日期/)
    assert.equal(queries.length,5)
    assert.deepEqual(parsers.trend({dateList:['12','01'],igniteCumulativeMileage:[100,0],fuelAvgList:[7.8,0]}).map(row=>[row.distance,row.fuel]),[[100,7.8],[0,0]])
  } finally {globalThis.fetch = old}
})

test('独立获取最新车检、分组项目、历史详情和双向车辆分享',async () => {
  const old = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const vehicle = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const calls:URL[] = []
  const replies = [{}, {checkTime:'2026-01-03',score:90,riskCount:2,status:'risk'},[{name:'制动',children:[{checkItemName:'刹车片'}]}],
    {riskList:[{name:'制动液'}],normalList:[{name:'轮胎',status:'normal'}]},
    {sharedPermId:'pid',perms:[{code:'car_dg'}]}, {sharerInfo:{mobile:'1'.repeat(11),startTime:'2026-09-01'}},
    {historyList:[{permissionName:'定位',endTime:'2026-09-08'}]}, {perms:[]},[],{users:[{userName:'用户',permName:'车况'}]}]
  globalThis.fetch = async input => {
    calls.push(new URL(String(input)))
    return Response.json({code:0,data:replies.shift()})
  }
  try {
    const current = await readVehicle(session,vehicle,'inspection')
    assert.deepEqual([current.status,current.score,current.abnormal],['有风险项',90,2])
    assert.equal(calls[0].pathname,'/appserver/api/carcheck/getCheckResult')
    assert.equal(calls[1].pathname,'/dg/app/api/check/result')
    const items = await readVehicle(session,vehicle,'catalog')
    assert.equal(items[0].title,'制动 · 刹车片')
    assert.equal(items[0].result,'')
    const details = await readVehicle(session,vehicle,'check',{id:'3'})
    assert.deepEqual(details.map(x=>x.abnormal),[true,false])
    const incoming = await readVehicle(session,vehicle,'shares')
    assert.equal(incoming[0].incoming,true)
    assert.equal(calls[5].pathname,'/app2/api/v2/car/getSharerInfo')
    assert.equal(calls[5].searchParams.get('sharedPermId'),'pid')
    assert.equal((await readVehicle(session,vehicle,'shareHistory'))[0].scope,'定位')
    const outgoing = await readVehicle(session,{...vehicle,id:'owner'},'shares')
    assert.equal(outgoing[0].incoming,false)
    assert.equal(calls[9].pathname,'/app2/api/v2/car/users')
  } finally {globalThis.fetch = old}
})

test('无历史时返回标明来源的最近车检，指定详情不冒用最新结果', async () => {
  const old = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const vehicle = {id:'sample',name:'demo',isNev:false,plate:'',trim:''}
  const paths:string[] = []
  globalThis.fetch = async input => {
    const path = new URL(String(input)).pathname
    paths.push(path)
    if(path.endsWith('/details')) return Response.json({code:40005})
    return Response.json({code:0,data:path.endsWith('/list') ? [] : {score:96,riskCount:0,normalCount:32}})
  }
  try {
    const [latest] = await readVehicle(session,vehicle,'diagnosis')
    assert.equal(latest.title,'最近一次车检')
    assert.equal(latest.abnormal,0)
    await assert.rejects(readVehicle(session,vehicle,'check',{id:'older'}),{code:'40005'})
    assert.deepEqual(paths,['/dg/app/api/check/list','/appserver/api/carcheck/getCheckResult','/dg/app/api/check/details'])
  } finally { globalThis.fetch = old }
})

test('维保记录优先使用当次维保里程，兼容单位、千分位和零值', () => {
  const records = parsers.history({list:[
    {maintainItem:'更换机油',maintainTime:'2026-06-07',maintainMile:'35,706 km',dealerName:'演示门店',mileage:45670},
    {maintainMile:0,mileage:110}, {maintainMile:'27501.2 公里'},
    {maintainMile:'--',maintenanceMileage:'5180'}, {mileage:3700},
    {maintainMile:'-1',nextMileage:30000}, {maintainMile:'12,34'},
  ]})
  assert.deepEqual(records[0],{title:'更换机油',date:'2026-06-07',mileage:35706,shop:'演示门店'})
  assert.deepEqual(records.map(r => r.mileage),[35706,0,27501.2,5180,3700,null,null])
})

test('发出的授权编号不触发接收方查询，钥匙分享与普通授权分离',async () => {
  const old = globalThis.fetch
  const session = {token:'synthetic',deviceId:'fixture',expiresAt:Date.now()+60000}
  const calls:URL[] = []
  const replies = [
    [{carId:'sample',sharePermId:'outgoing'}],
    {users:[{permissionName:'查看车况'}]}, {historyList:[]},
    {users:[{permissionName:'远程车控'}]},
    {users:[{userInfo:{mobile:'1'.repeat(11)},shareKeyList:[{startTime:'2026-06-01',keyStatusName:'有效'}]},
      {receiverInfo:{mobile:'2'.repeat(11)},permissionName:'数字钥匙'},
      {permissionName:'车辆定位'},{permissionName:'蓝牙钥匙',incoming:true}],
      shareKeyList:[{mobile:'3'.repeat(11),keyStatusName:'已到期'}]},
  ]
  globalThis.fetch = async (input,init) => {
    const url = new URL(String(input))
    calls.push(url)
    assert.equal(init?.method,url.pathname.endsWith('/users-history') ? 'POST' : 'GET')
    return Response.json({code:0,data:replies.shift()})
  }
  try {
    const [car] = await getVehicles(session)
    const users = await readVehicle(session,car,'shares')
    assert.equal(users[0].incoming,false)
    await readVehicle(session,car,'shareHistory')
    assert.equal(calls[2].searchParams.get('sharePermId'),'outgoing')
    assert.equal(calls[2].searchParams.has('sharedPermId'),false)
    const keys = await readVehicle(session,car,'keyShares')
    assert.deepEqual(calls.slice(1).map(u=>u.pathname),['/app2/api/car/users','/app2/api/v2/car/users-history','/app2/api/v2/car/users','/app2/api/car/users'])
    assert.equal(keys.length,3)
    assert.ok(keys.every(k => k.digital && !k.incoming && k.label.includes('****')))
    assert.deepEqual(keys.map(k=>k.label.slice(-1)).sort(),['1','2','3'])
    assert.deepEqual(parsers.keyShares({list:[{permissionName:'远程车控'},{permissionName:'查看车况'}]}),[])
  } finally {globalThis.fetch = old}
})
