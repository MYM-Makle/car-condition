import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatTime, getVehicles, parseCondition } from '../src/changan.ts'
import { parsers, readVehicle, type Resource } from '../src/readings.ts'

test('坐标校验、地址降级、未知坐标系不导航', () => {
  assert.throws(() => parsers.location({lat:0,lng:0}),/定位/)
  assert.equal(parsers.location({address:'停车场',lat:99,lng:90}).coords,null)
  assert.equal(parsers.location({location:{latitude:'29',longitude:107}}).coordinate,'')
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
