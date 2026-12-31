import { formatTime, parseCondition, type Condition, type Vehicle } from './changan.ts'
import { parsers, type Resource, type Query, type Readings } from './readings.ts'

export const vehicles: Vehicle[] = [
  { id: 'fuel', name: '逸动 PLUS', plate: '桂K · ***88', modelPlate: '桂K88T88', trim: '2021款 旗舰版', isNev: false },
  { id: 'ev', name: '逸动 EV', plate: '渝A · ***82', trim: '纯电版', isNev: true },
]

export async function condition(car: Vehicle, previous?: Condition) {
  await new Promise(resolve => setTimeout(resolve, 350))
  if (previous) return { ...previous, updated: formatTime(Date.now()) }
  return parseCondition({
    updateTime: new Date().toISOString(), environmentalTemp: 18,
    doorStatus: 0, dormerStatus: 0, trunkStatus: 0, engineStatus: 0, hood: 0, lowBeam:0, positionLight:0, tireTemperature: [31,31,30,29],
    ...(car.isNev ? {
      lockStatus: 0, windowStatus: 1, acStatus: 1, evMiles: 319, batteryPercent: 80,
      temperature: 22, totalMileage: 8653, tirePressure: [241, 239, 244, 242], batteryVoltage: 12.8,
    } : {
      lockStatus: 1, windowStatus: 0, acStatus: 0, fuelMiles: 468, fuelPercent: 80, fuelLiters: 42, temperature: 24,
      totalMileage: 38420, tirePressure: [240, 240, 230, 230], batteryVoltage: 12.6,
    }),
  })
}

export function sample<K extends Resource>(car: Vehicle, name: K, query: Query = {}): Readings[K] {
  const ev = car.isNev
  const date = (days: number) => new Date(Date.now()+28800000-days*86400000).toISOString().slice(0,10)
  const start = ev ? '滨江公园北门' : '南坪万达广场地下车库'
  const end = ev ? '科技馆停车区' : '渝北区星光大道 B2 车库'
  const trips = [0,1].map(i => ({ id: String(i+1), startTime: date(i)+(i?' 18:15':' 08:24'), endTime: date(i)+(i?' 18:47':' 09:02'),
    startAddress: i ? end : start, endAddress: i ? start : end, score: i ? 92 : 96,
    distance: ev ? 9.5+i : i ? 17.9 : 18.4, minutes: i ? 32 : 38,
    avgFuelConsumption: ev ? null : i ? 6.6 : 6.2, avgPowerConsumption: ev ? 12.8 : null }))
  const points = [[0,0],[2,3],[5,5],[9,5],[9,8],[11,8],[13,11],[16,12],[18,14]].map(([x,y]) => ({lng:106.52+x*.002, lat:29.51+y*.004}))
  const plan = {tripId:'demo',title:'工作日出发',executeTime:'08:00',enable:1,aheadSecond:300,items:[{type:'airConditioner',params:{temperature:24,windPower:2}}]}
  const data: Record<Resource, unknown> = {
    protocol:ev?'MQTT':'TLV', functions:['airBtn','doorBtn','bookAirBtn'], tracking:{enable:true}, reportStatus:{enable:true},
    plans:[plan], plan, planHistory:[{...plan,taskId:'demo',statusDesc:'已完成'}], planStatus:'已完成',
    rankings:[{rank:1,mileage:2428},{rank:2,mileage:2186}], myRank:{rank:7,mileage:1200},
    detail: { carName: car.name, confName: car.trim, carColor: ev ? '珍珠白' : '钛光银', carProtocol: ev ? 'MQTT' : 'TLV' },
    permissions: ['车况查询','车辆定位','行程记录','车检报告','车模演示'],
    location: { ...points.at(-1), address:end, coordType:'GCJ02', updateTime: date(0)+' 09:02' },
    trips, trip: { ...trips[Number(query.id)-1], points:query.id==='2' ? points.reverse() : points },
    diagnosis: [0,1].map(i => ({checkId:String(i+1), checkTime:date(i*7), title:i?'行前快检':'全车体检', score:i?98:99, normalCount:i?67:68, abnormalCount:i})),
    inspection: { checkId:'1', checkTime:date(0)+' 08:24', status:'normal', score:98, normalCount:68, riskCount:0 },
    catalog: ['发动机状态','蓄电池电压','轮胎压力','车身与灯光','座舱空调','车联网通信'].map(name=>({name,result:'正常'})),
    check: [{name:'发动机与动力系统',result:'正常'}, {name:'蓄电池电压',result:'正常'}, {name:'轮胎压力',result:query.id==='2'?'左前轮压力偏低':'正常',abnormal:query.id==='2'}],
    pressure: ['左前轮','右前轮','左后轮','右后轮'].map(name => ({ name, result:'正常' })),
    balance: { remainingGB: ev ? 5.6 : 14.2, endTime:date(-30) },
    day: { ...trips[0], date:date(0), drivingScore:96, nightDrivingHourP:0, rapidAcceleration:1, rapidDeceleration:0, tripCount:1 },
    month: { ...trips[0], month:date(0).slice(0,7), drivingScoreAvg:92, drivingScoreMax:99,rapidAcceleration:2,rapidDeceleration:1, igniteCumulativeMileage:ev?516:1248, minutes:ev?959:2143, tripCount:ev?28:65,avgFuelConsumption:ev?null:6.4 },
    trend: [6.2,6.8,5.3,7.1,5.8,6.6,6.2].map((n,i) => ({date:date(6-i),avgFuelConsumption:ev?null:n,avgPowerConsumption:ev?n*2:null})),
    maintenance: { remainMileage:ev?1347:1580, nextMileage:ev?10000:40000, nextDate:date(-45) },
    history: ['常规小保养 · 机油机滤','空调滤芯 + 节气门清洗','常规保养'].map((maintainItem,index)=>({maintainItem,maintainTime:date(90+index*90),maintainMile:(ev?[5000,3000,1000]:[30120,22450,15080])[index],dealerName:'长安汽车服务中心'})),
    messages: [{title:'车辆已闭锁',content:'车门已关闭，车辆已上锁。',sendTime:date(0)+' 09:03'}, {title:'保养提醒',content:'可在服务页查看下次保养时间。',sendTime:date(1)+' 10:30'}],
    media: [{title:'停车全景',createTime:date(0)+' 09:05'}], shares: [{permissionName:'仅查看车况',startTime:date(3)}],
    keyShares: ev ? [] : {shareKeyList:[{receiverName:'甲用户',startTime:date(7),statusName:'模拟有效'}, {receiverName:'乙用户',startTime:date(3),endTime:date(-7),statusName:'模拟有效'}]},
    shareHistory:[{permissionName:'车辆定位',startTime:date(8),endTime:date(7),statusName:'已到期'}], cities:[{cityId:'demo',cityName:'重庆市'}], violations: [],
  }
  const result = parsers[name](data[name])
  if (name === 'media') return [{ title:'停车全景',date:date(0)+' 09:05',image:'/eado/panorama.jpg' }] as Readings[K]
  return result as Readings[K]
}
