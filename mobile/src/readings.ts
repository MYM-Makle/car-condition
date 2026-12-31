import { ApiError, waitForReceipt, formatTime, maintenanceIds, numberOf, record, request, sharedPermissions, sharingIds, text, type Session, type Vehicle } from './changan.ts'

type Row = Record<string, unknown>
export type Query = { id?: string; startTime?: string; endTime?: string; date?: string; page?: string; cityId?:string; authorization?:string }

function object(value: unknown): Row {
  if (!record(value)) throw new ApiError('暂无可用数据')
  return value
}

function list(value: unknown, ...names: string[]): Row[] {
  if (value == null) return []
  if (record(value)) {
    for (const name of [...names, 'list', 'records', 'rows', 'items']) {
      if (Array.isArray(value[name])) return value[name].filter(record)
    }
  }
  if (Array.isArray(value)) return value.filter(record)
  throw new ApiError('列表格式暂不支持')
}

function identifier(id: unknown) {
  return Number.isSafeInteger(id) ? String(id) : text(id)
}

function point(row: Row) {
  const lng = numberOf(row.longitude ?? row.lng ?? row.lon)
  const lat = numberOf(row.latitude ?? row.lat)
  if (lng == null || lat == null || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (!lng && !lat)) return null
  return { lng, lat }
}

function report(value: unknown) {
  const source = object(value)
  const row = record(source.report) ? source.report : source
  const hours = numberOf(row.parkDrivingHour)
  return {
    distance: numberOf(row.igniteCumulativeMileage ?? row.distance ?? row.mileage ?? row.totalMileage ?? row.driveMileage),
    minutes: numberOf(row.minutes ?? row.driveMinutes ?? row.durationMinutes) ?? (hours == null ? null : Math.round(hours * 60)),
    fuel: numberOf(row.fuelAvg ?? row.avgFuelConsumption ?? row.averageFuelConsumption ?? row.avgOilConsumption),
    electric: numberOf(row.powerAvg ?? row.electricAvg ?? row.avgPowerConsumption ?? row.averageEnergyConsumption),
    count: numberOf(row.tripCount ?? row.driveCount ?? row.igniteCount),
    date: identifier(row.date ?? row.reportDate ?? row.month ?? row.queryDay ?? row.queryMonth),
    score: numberOf(row.drivingScore ?? row.drivingScoreAvg), maxScore:numberOf(row.drivingScoreMax),
    night: numberOf(row.nightDrivingHourP), fatigue: numberOf(row.fatigueDrivingHourP),
    accelerations: numberOf(row.rapidAcceleration), brakes: numberOf(row.rapidDeceleration),
    carbon: numberOf(row.carbonEmissionAvg), earliest: text(row.earliestTime),
  }
}

function trip(row: Row) {
  return {
    ...report(row), id: identifier(row.id ?? row.trajectoryId ?? row.tripId),
    startTime: identifier(row.startTime), endTime: identifier(row.endTime),
    from: text(row.startAddress ?? row.startAddr ?? row.startName), to: text(row.endAddress ?? row.endAddr ?? row.endName),
    score: numberOf(row.score ?? row.driveScore ?? row.drivingScore),
  }
}

const children = ['checkItems','itemList','checkItemList','checkItemVOList','checkDetails','checkDetailList','details','children','checkList','list','items','records','rows']
function checkItems(data: unknown, group = '', risk = false): {title:string; result:string; abnormal:boolean}[] {
  if (record(data) && record(data.checkResult)) return checkItems(data.checkResult,group,risk)
  if (record(data) && (Array.isArray(data.riskList) || Array.isArray(data.normalList))) {
    return [...checkItems(data.riskList,group,true), ...checkItems(data.normalList,group)]
  }
  const rows = record(data) && !children.some(k => Array.isArray(data[k])) ? [data] : list(data,...children)
  return rows.flatMap(row => {
    const title = text(row.itemName ?? row.checkItemName ?? row.checkName ?? row.name ?? row.title ?? row.categoryName)
    const nested = children.find(key => Array.isArray(row[key]) && row[key].length)
    if (nested) return checkItems(row[nested],title || group,risk)
    const status = text(row.status ?? row.checkStatus).toLowerCase()
    const result = text(row.resultDesc ?? row.description ?? row.result ?? row.checkResult ?? row.statusName)
    const abnormal = risk || row.abnormal === true || row.isNormal === false || row.normal === false || status === 'risk' || result === '异常'
    if (!title && !result) return []
    return [{title:group && title ? `${group} · ${title}` : title || group,
      result:result || (abnormal ? '有风险' : status === 'normal' || row.isNormal === true ? '正常' : ''),abnormal}]
  })
}

function inspection(row: Row) {
  const status = text(row.status ?? row.checkStatus)
  return { id:identifier(row.checkId ?? row.id ?? row.recordId), date:formatTime(row.checkTime ?? row.createTime ?? row.date),
    title:text(row.checkName ?? row.title ?? row.resultDesc), score:numberOf(row.score ?? row.checkScore),
    normal:numberOf(row.normalCount ?? row.passCount), abnormal:numberOf(row.riskCount ?? row.abnormalCount ?? row.errorCount),
    status:status === 'risk' ? '有风险项' : status === 'normal' ? '正常' : status,
    items:children.some(key => Array.isArray(row[key])) || row.riskList || row.normalList ? checkItems(row) : [],
  }
}

const keyLists = ['shareKeyList','keyShareList','shareKeysRecord','sharedKeys','digitalKeyShareList']
function sharing(value:unknown, incoming = false, keysOnly = false) {
  const source = incoming && record(value) && record(value.sharerInfo) ? value.sharerInfo : value
  const names = ['userList','users','carUsers','carUserList','shareList','shareUserList','sharedUserList','historyList','list','records','rows','items']
  const rows = record(source) && !names.some(key => Array.isArray(source[key])) ? [source] : list(source,...names)
  const entries: {row:Row; keyRecord:boolean; parent?:Row}[] = []
  // 仅提取服务端明确标注的钥匙分享信息，普通定位、车况与车控授权不能当作钥匙。
  const envelope = keysOnly && record(source) && !rows.includes(source) ? source : null
  for (const row of envelope ? [envelope,...rows] : rows) {
    const count = entries.length
    if (keysOnly) for (const key of keyLists) {
      const children = row[key]
      if (Array.isArray(children)) for (const child of children) if (record(child)) entries.push({row:child,keyRecord:true,parent:row})
    }
    if (row !== envelope && count === entries.length) entries.push({row,keyRecord:false})
  }
  return entries.flatMap(({row,keyRecord,parent}) => {
    const person = row.receiverInfo ?? row.userInfo
    const user = record(person) ? person : row
    const recipient = record(parent?.userInfo) ? parent.userInfo : parent
    const phone = text(row.receiverPhone ?? row.sharedPhone ?? user.phone ?? user.mobile ?? user.userPhone ?? user.sharePhone ?? user.sharerPhone ?? user.mobilePhone ?? recipient?.phone ?? recipient?.mobile)
    const name = text(row.receiverName ?? user.nickName ?? user.nickname ?? user.userName ?? user.name ?? user.sharerName ?? recipient?.userName ?? recipient?.name)
    const label = phone.length >= 7 ? phone.slice(0,3)+'****'+phone.slice(-4) : name ? name.slice(0,1)+'**' : '授权用户'
    const perms = row.perms ?? row.permissions ?? row.permList
    const scope = text(row.permissionName ?? row.permName ?? row.shareName) || (Array.isArray(perms) ? perms.map(p => record(p) ? text(p.name ?? p.permName ?? p.code) : text(p)).filter(Boolean).join('、') : '')
    const kind = text(row.keyTypeName ?? row.shareTypeName ?? row.keyType ?? row.shareType)
    const digital = keyRecord || row.isDigitalKey === true || row.isBluetoothKey === true || /(?:蓝牙|数字|虚拟|车)钥匙|(?:digital|bluetooth|ble|virtual)[_-]?key/i.test(`${kind} ${scope}`)
    if (keysOnly && (!digital || row.incoming === true || row.direction === 'incoming' || row.isOwner === true || parent?.incoming === true || parent?.direction === 'incoming')) return []
    const expires = formatTime(row.endTime ?? row.expireTime ?? row.validEndTime)
    const start = formatTime(row.startTime ?? row.createTime ?? row.validStartTime)
    const status = text(row.statusName ?? row.shareStatusName ?? row.keyStatusName)
    if (!phone && !name && !scope && !expires && !start && !row.sharedPermId && !row.sharePermId && !status) return []
    return [{label,scope,expires,start,incoming,digital,status}]
  })
}

function airPlan(row:Row) {
  const items = Array.isArray(row.items) ? row.items.filter(record) : []
  const item = items.find(entry => entry.type === 'airConditioner' || entry.funType === 'air')
  const params = record(item?.params) ? item.params : {}
  const air = record(row.airConditioning) ? row.airConditioning : {}
  const tenths = numberOf(air.airTemperature)
  const temperature = numberOf(params.temperature) ?? (tenths == null ? null : tenths / 10)
  const enabled = row.enable ?? row.enabled
  const wind = numberOf(params.windPower ?? air.airWind)
  const id = identifier(row.tripId ?? row.id)
  const airOnly = Array.isArray(row.items) && row.items.length===1 && item?.type==='airConditioner' && params.cmd==='OpenAir'
  return {
    controllable:airOnly && (enabled===false || numberOf(enabled)===0) && !!climateAction(['TLVAir','start',id,temperature,temperature,wind].join(':')),
    id, title:text(row.title ?? row.taskName) || '备车计划',
    time:text(row.executeTime), days:Array.isArray(row.executeDate) ? row.executeDate.map(identifier).filter(Boolean).join('、') : text(row.executeDate),
    enabled:enabled === true || numberOf(enabled) === 1 ? true : enabled === false || numberOf(enabled) === 0 ? false : null,
    temperature:temperature != null && temperature >= 14 && temperature <= 35 ? temperature : null,
    wind, ahead:numberOf(row.aheadSecond),
    task:identifier(row.taskId), status:text(row.handleStatusDesc ?? row.statusDesc ?? row.status),
  }
}

function ranking(row:Row) {
  return { rank:numberOf(row.rank ?? row.ranking ?? row.rankNo), km:numberOf(row.mileage ?? row.totalMileage ?? row.distance ?? row.km) }
}

export const parsers = {
  protocol(value:unknown) {
    const type = text(record(value) ? value.protocolType ?? value.carProtocol : value).toUpperCase()
    return type === 'TLV' || type === 'MQTT' ? type : ''
  },
  functions(value:unknown) {
    const labels:Record<string,string> = { airBtn:'空调', bookAirBtn:'预约空调', airGradeBtn:'风量调节', airControlS401:'空调控制', purificationBtn:'空气净化', doorBtn:'车门锁', trunkBtn:'后备箱', engineBtn:'发动机', WindowSeamsBtn:'车窗留缝', SkylightWarpingBtn:'天窗起翘' }
    const source = record(value) ? value.functions ?? value.funcList ?? value.functionList ?? value.list ?? value : value
    const entries = Array.isArray(source) ? source : record(source) ? Object.keys(source).filter(key => source[key] === true || source[key] === 1) : []
    const names = entries.map(entry => {
      const row = record(entry) ? entry : {}
      if (row.enabled === false || row.support === false || numberOf(row.enabled) === 0 || numberOf(row.support) === 0) return ''
      const key = text(row.funcCode ?? row.functionCode ?? row.code ?? row.key ?? entry).replace(/^#/,'')
      return text(row.funcName ?? row.functionName ?? row.name) || (Object.hasOwn(labels,key) ? labels[key] : '')
    })
    return [...new Set(names.filter(Boolean))]
  },
  plans(value:unknown, protocol = '') { return { protocol, entries:list(value,'smartTripList','tripList','plans').map(airPlan) } },
  plan(value:unknown) { return airPlan(object(value)) },
  planHistory(value:unknown) { return list(value,'historyList','tripList').map(airPlan) },
  planStatus(value:unknown) {
    const row = record(value) ? value : {}
    return text(row.handleStatusDesc ?? row.statusDesc ?? row.handleStatus ?? row.status ?? value) || '未返回执行状态'
  },
  rankings(value:unknown) { return list(value,'rankList','mileageRankList').map(ranking).filter(item => item.km != null && item.km >= 0) },
  myRank(value:unknown) { return ranking(object(value)) },
  tracking:featureState,
  reportStatus:featureState,
  detail(value: unknown) {
    const row = object(value)
    return { name: text(row.carName ?? row.seriesName), trim: text(row.confName ?? row.modelName),
      version: text(row.carProtocol), color: text(row.colorName ?? row.carColor),
      vinSuffix: text(row.vin).length === 17 ? text(row.vin).slice(-4) : '' }
  },
  permissions(value: unknown) {
    const payload = record(value) && 'data' in value ? value.data : value
    const source = record(payload) ? payload.permissions ?? payload.perms ?? payload.permList ?? payload.list ?? payload : payload
    if (record(source)) {
      return Object.keys(source).filter(key => (source[key] === true || source[key] === 1) &&
        (source !== payload || key.startsWith('car_') || key === 'basic') && !['success','code','status'].includes(key))
    }
    if (!Array.isArray(source)) return []
    return source.map(row => {
      if (!record(row)) return text(row)
      if (row.enabled === false || row.enabled === 0 || row.authorized === false || row.authorized === 0) return ''
      return text(row.permName) || text(row.permissionName) || text(row.name) || text(row.code)
    }).filter(name => name && name.toLowerCase() !== 'success')
  },
  location(value: unknown, requestedSystem = '') {
    const source = object(value)
    const row = record(source.location) ? source.location : source
    const coords = point(row)
    const address = text(row.address ?? row.addressName ?? row.locationAddress ?? row.formattedAddress ?? source.address)
    if (!coords && !address) throw new ApiError('暂无有效定位')
    const declared = [row.coordType, row.coordinateType, source.coordType, source.coordinateType, row.mapType, source.mapType]
      .map(value => text(value).trim()).find(Boolean)
    const system = (declared || requestedSystem).replace(/[-_\s]/g, '').toUpperCase()
    const coordinate = ['GCJ02','GAODE','AMAP'].includes(system) ? 'gaode' : ['WGS84','GPS'].includes(system) ? 'wgs84' : ''
    return { coords, coordinate, address, updated: formatTime(row.locationTime ?? row.updateTime ?? row.gpsTime) }
  },
  trips(value: unknown) { return list(value,'trajectoryList','tripList').map(trip).filter(t => t.id || t.from || t.to || t.startTime) },
  trip(value: unknown) {
    const row = Array.isArray(value) ? { points: value } : object(value)
    const points = row.points ?? row.pointList ?? row.trajectoryList ?? row.trackList ?? row.list
    return { ...trip(row), points: list(points).map(point).filter(p => p !== null) }
  },
  diagnosis(value: unknown) {
    if (record(value) && !Object.keys(value).length) return []
    const rows = record(value) && (value.checkId != null || value.checkTime != null || value.normalCount != null || value.riskCount != null) ? [value] : list(value,'checkList','checkRecordList','historyList','resultList')
    return rows.map(inspection).filter(row => row.id || row.title || row.date || row.score != null || row.normal != null || row.abnormal != null)
  },
  inspection(value:unknown) {
    const source = Array.isArray(value) ? value[0] : value
    const row = record(source) && record(source.checkResult) ? source.checkResult : source
    return inspection(record(row) ? row : {})
  },
  catalog: checkItems,
  check: checkItems,
  pressure: checkItems,
  balance(value: unknown) {
    const row = Array.isArray(value) ? object(value[0]) : object(value)
    const gb = numberOf(row.remainingGB ?? row.remainGB)
    const mb = numberOf(row.remainingMB ?? row.remainMB)
    const amount = gb ?? (mb == null ? numberOf(row.balance ?? row.surplus ?? row.remainFlow ?? row.remaining) : Math.round(mb / 1024 * 100) / 100)
    const unit = gb != null || mb != null ? 'GB' : text(row.unit ?? row.flowUnit)
    if (amount == null && !text(row.balanceText)) throw new ApiError('暂无流量余额')
    return { label: text(row.balanceText) || `${amount} ${unit}`.trim(), expires: text(row.expireTime ?? row.endTime) }
  },
  day: report,
  month: report,
  trend(value: unknown) {
    if (record(value) && Array.isArray(value.dateList)) {
      const miles = Array.isArray(value.igniteCumulativeMileage) ? value.igniteCumulativeMileage : []
      const fuels = Array.isArray(value.fuelAvgList) ? value.fuelAvgList : []
      const power = Array.isArray(value.powerAvgList) ? value.powerAvgList : []
      return value.dateList.map((date:unknown,i:number) => report({date,distance:miles[i],fuelAvg:fuels[i],powerAvg:power[i]}))
    }
    return list(value,'trendList').map(report)
  },
  maintenance(value: unknown) {
    const row = object(value)
    return { remaining: numberOf(row.remainMileage ?? row.remainingMileage), mileage: numberOf(row.nextMileage ?? row.nextMaintainMileage),
      date: text(row.nextDate ?? row.nextMaintainDate ?? row.maintenanceDate) }
  },
  history(value: unknown) {
    return list(value,'historyList','maintainList').map(row => {
      let mileage: number | null = null
      for (const value of [row.maintainMile,row.maintainMileage,row.maintenanceMileage,row.mileage]) {
        const raw = text(value).replace(/\s*(?:km|公里|千米)$/i,'').trim()
        const km = numberOf(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw) ? raw.replaceAll(',','') : raw || value)
        if (km != null && km >= 0) { mileage = km; break }
      }
      return { title:text(row.maintainItem) || text(row.maintenanceTypeName ?? row.itemName ?? row.title),
        date:formatTime(row.maintainTime || row.maintenanceDate || row.createTime), mileage,
        shop:text(row.dealerName) || text(row.storeName ?? row.shopName) }
    })
  },
  messages(value: unknown) {
    return list(value,'infoList').map(row => ({ title: text(row.title ?? row.infoTitle), body: text(row.content ?? row.infoContent ?? row.summary),
      date: formatTime(row.sendTime ?? row.createTime) })).filter(row => row.title || row.body)
  },
  media(value: unknown) {
    return list(value,'fileList','mediaList').map(row => {
      const url = text(row.fileUrl ?? row.imageUrl ?? row.url)
      return { title: text(row.fileName ?? row.title), date: formatTime(row.createTime ?? row.takeTime),
        image: /^https:\/\/(?:[\w-]+\.)+changan\.com\.cn\//i.test(url) ? url : '' }
    })
  },
  shares: sharing,
  keyShares(value:unknown) { return sharing(value,false,true) },
  shareHistory: sharing,
  cities(value: unknown) {
    return list(value,'cityList').flatMap(row => Array.isArray(row.cityList) ? list(row.cityList) : [row]).map(row => ({
      id:identifier(row.cityid ?? row.cityId ?? row.id), name:text(row.cityname ?? row.cityName ?? row.name),
    })).filter(city => city.id && city.name)
  },
  violations(value: unknown) {
    return list(value,'violationList').map(row => ({ date: text(row.time ?? row.violationTime),
      title: text(row.reason ?? row.content), place: text(row.address ?? row.place), fine: numberOf(row.fine) }))
  },
}

export type Resource = keyof typeof parsers
export type Readings = { [K in Resource]: ReturnType<typeof parsers[K]> }
export type ReadVehicle = <K extends Resource>(name: K, query?: Query) => Promise<Readings[K]>

// 当天和当月的报告可能尚未生成。只有未指定日期且上游明确返回空数据时，才回查已结束的周期。
async function loadReport(session:Session, car:Vehicle, daily:boolean, date:string, explicit:boolean) {
  const cursor = new Date(`${date}T00:00:00Z`)
  if (!Number.isFinite(cursor.getTime()) || cursor.toISOString().slice(0,10) !== date) throw new ApiError('报告日期无效')
  if (!daily) cursor.setUTCDate(1)
  let path = daily ? '/app2/api/car-report/car-report-day' : '/app2/api/car-report/car-report-month'
  const limit = explicit ? 1 : daily ? 7 : 12
  const started = Date.now()
  for (let i=0; i<limit; i++) {
    if (Date.now()-started > 28000) throw new ApiError('查询报告用时过长，请选择具体日期')
    const period = cursor.toISOString().slice(0,daily ? 10 : 7)
    const params = { carId:car.id,[daily ? 'queryDay' : 'queryMonth']:period.replaceAll('-','') }
    let data: unknown
    try { data = await request('GET',path,{...params},session,car.isNev) }
    catch (error) {
      if (daily || i || !(error instanceof ApiError) || error.code !== '40005') throw error
      path = '/app2/api/car-report/getCarUseReportMonth'
      data = await request('GET',path,params,session,car.isNev)
    }
    if (Array.isArray(data)) data = data[0]
    if (data != null && (!record(data) || Object.keys(data).length)) {
      const result = report(data)
      if (!Object.entries(result).some(([key,value]) => key !== 'date' && value !== null && value !== '')) throw new ApiError('报告字段暂不支持，请更换日期或重试')
      result.date = result.date.replace(/^(\d{4})(\d{2})(\d{2})?$/,(_,y,m,d) => `${y}-${m}${d ? '-'+d : ''}`) || period
      return result
    }
    if (daily) cursor.setUTCDate(cursor.getUTCDate()-1)
    else cursor.setUTCMonth(cursor.getUTCMonth()-1)
  }
  throw new ApiError(explicit ? '所选日期暂无用车报告' : daily ? '近 7 天暂无日报' : '近 12 个月暂无月报','EMPTY')
}

function featureState(value:unknown) {
  const state = record(value) ? value.enable ?? value.enabled : value
  return { enabled:state === true || numberOf(state) === 1 ? true : state === false || numberOf(state) === 0 ? false : null }
}

const planAccess = new WeakMap<Vehicle,{session:Session; plans:Set<string>; tasks:Set<string>}>()

export function climateAction(command:string) {
  const match = /^TLVAir:(save|start):([\w-]{1,100}):(\d{2}):(\d{2}):([1-5])$/.exec(command)
  if (!match) return
  const [,mode,id,previous,target,fan] = match
  const temperature = Number(target)
  if (/^(list|get-history|create|update|delete|execute|enable-status)$/i.test(id) || temperature<16 || temperature>32 || (mode==='start') !== (previous===target)) return
  return {command,id,previous:Number(previous),temperature,wind:Number(fan),start:mode==='start',
    label:(mode==='start'?'启动空调':'保存空调计划')+' '+temperature+'°C · '+fan+' 档',patch:{}}
}

export async function executeClimate(session:Session,car:Vehicle,command:string,ciphertext:string,stillActive:()=>boolean) {
  const action = climateAction(command)
  const access = planAccess.get(car)
  if (!action || access?.session!==session || !access.plans.has(action.id)) throw new ApiError('请刷新当前车辆的 TLV 备车计划')
  if (!/^[A-Za-z0-9+/]{170,684}={0,2}$/.test(ciphertext) || ciphertext.length%4 || ![128,256,384,512].includes(atob(ciphertext).length)) throw new ApiError('车控参数无效')
  const carId = car.id
  const base = '/app2/api/smart-trip/'
  const readPlan = async () => {
    const row = object(await request('GET',base+action.id,{carId,loading:'true'},session,car.isNev))
    const plan = airPlan(row)
    if (plan.id!==action.id || (row.carId!=null && identifier(row.carId)!==carId) || !plan.controllable || plan.wind!==action.wind || plan.temperature!==action.previous || access!==planAccess.get(car) || !stillActive()) throw new ApiError('计划或车辆已变化，请刷新后确认')
    return row
  }
  const row = await readPlan()
  const verified = await request('POST','/app2/api/control/check-pin',{},session,car.isNev,{carId,pin:ciphertext})
  if (verified!==true && !(record(verified) && verified.verified===true)) throw new ApiError('未获得车控码验证通过的回执，未操作空调')
  if (access!==planAccess.get(car) || !stillActive()) throw new ApiError('备车计划已刷新，请重新确认')
  if (!action.start) {
    const item = (row.items as Row[])[0]
    const params = {...object(item.params),temperature:action.temperature}
    const payload:Row = {carId,items:[{...item,params}],airConditioning:{acControl:1,airTemperature:action.temperature*10,airWind:action.wind}}
    for (const key of ['title','userId','aheadSecond','enable','cardModel','executeTime','executeDate','freqType']) if (key in row) payload[key]=row[key]
    if (row.enable==null) throw new ApiError('缺少预约开关，未修改计划')
    await request('POST',base+'update/'+action.id,{},session,car.isNev,undefined,payload)
    const updated = await readVehicle(session,car,'plan',{id:action.id})
    if (updated.id!==action.id || !updated.controllable || updated.temperature!==action.temperature || updated.wind!==action.wind) throw new ApiError('未能确认新温度，请刷新计划核实')
    return {completed:true}
  }
  await readPlan()
  const result = await request('POST',base+'execute/'+action.id,{},session,car.isNev,undefined,{carId})
  const taskId = identifier(record(result)?result.taskId:result)
  if (!/^[\w-]{1,100}$/.test(taskId)) throw new ApiError('未返回任务编号，请核实车况，勿重复启动')
  access.tasks.add(taskId)
  return waitForReceipt(taskId,()=>request('GET',base+'execute/status',{taskId},session,car.isNev),1500)
}

export async function readVehicle<K extends Resource>(session: Session, car: Vehicle, name: K, query: Query = {}): Promise<Readings[K]> {
  const access = planAccess.get(car)
  const today = new Date(Date.now()+8*3600000).toISOString().slice(0,10)
  const date = query.date || today
  const params: Record<string,string> = { carId: car.id }
  const page = query.page ?? '1'
  let routes: ['GET' | 'POST', string][]
  let protocol = ''
  switch (name) {
    case 'protocol': routes = [['POST','/app-apigw/vot-api-server/api/product/getProtocolTypeByCarId'],['GET','/app-apigw/vot-api-server/api/product/getProtocolTypeByCarId']]; break
    case 'functions': {
      const raw = await request('POST','/app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc',{},session,car.isNev,undefined,{carId:car.id})
        .catch(error => { if (error instanceof ApiError && error.code === '40005') return []; throw error })
      const result = parsers.functions(raw)
      if (result.length) return result as Readings[K]
      routes = [['GET','/app2/api/car/func']]; break
    }
    case 'plans': {
      planAccess.delete(car)
      protocol = await readVehicle(session,car,'protocol')
      const legacy = '/app2/api/smart-trip/list'
      const modern = '/app-apigw/orchestrate/api/smart-trip/vehicle/v1.0/list'
      routes = protocol === 'MQTT' ? [['GET',modern]] : protocol === 'TLV' ? [['GET',legacy]] : [['GET',legacy],['GET',modern]]
      break
    }
    case 'plan':
      if (!query.id || !/^[\w-]{1,100}$/.test(query.id) || /^(list|get-history|create|update|delete|execute|enable-status)$/i.test(query.id) || access?.session !== session || !access.plans.has(query.id)) throw new ApiError('请刷新当前车辆的备车计划')
      params.loading = 'true'
      routes = [['GET','/app2/api/smart-trip/'+query.id]]; break
    case 'planHistory':
      if (access?.session !== session) throw new ApiError('请先查询当前车辆的备车计划')
      routes = [['GET','/app2/api/smart-trip/get-history']]; break
    case 'planStatus':
      if (!query.id || !/^[\w-]{1,100}$/.test(query.id) || access?.session !== session || !access.tasks.has(query.id)) throw new ApiError('请刷新当前车辆的备车任务')
      delete params.carId
      params.taskId = query.id
      routes = [['GET','/app2/api/smart-trip/execute/status']]; break
    case 'reportStatus': routes = [['GET','/app2/api/car-report/get-status'],['POST','/app2/api/car-report/get-status']]; break
    case 'rankings': routes = [['GET','/app2/api/car-report/mileage-rank-list']]; break
    case 'myRank': routes = [['GET','/app2/api/car-report/mileage-rank-my']]; break
    case 'tracking': routes = [['POST','/app2/api/trajectory/status'],['GET','/app2/api/trajectory/status']]; break
    case 'detail': routes = [['GET','/app2/api/car/detail']]; break
    case 'permissions': routes = [['GET','/app2/api/car/perms'],['GET','/app2/api/v2/car/perms']]; break
    case 'location':
      params.mapType = 'GCJ02'
      routes = [['GET','/app2/api/car/location'],['POST','/appserver/api/cardata/getCarLocation']]; break
    case 'trips':
      params.startDate = date.slice(0,7)+'-01'
      params.endDate = date
      routes = [['GET','/app2/api/trajectory/list']]; break
    case 'trip':
      if (!query.id) throw new ApiError('缺少行程编号')
      params.id = query.id
      if (query.startTime) params.startTime = query.startTime
      if (query.endTime) params.endTime = query.endTime
      routes = [['GET','/app2/api/trajectory/detail']]; break
    case 'inspection': routes = [['POST','/appserver/api/carcheck/getCheckResult'],['POST','/dg/app/api/check/result']]; break
    case 'catalog': routes = [['POST','/appserver/api/carcheck/getAllCheckItem']]; break
    case 'diagnosis': {
      if (query.id) params.checkId = query.id
      try {
        const history = parsers.diagnosis(await request('POST','/dg/app/api/check/list',params,session,car.isNev))
        if (history.length || query.id) return history as Readings[K]
      } catch (e) {
        if (!(e instanceof ApiError) || e.code !== '40005' || query.id) throw e
      }
      // 老车型可能只提供最近一次结果，不能把它当作任意历史记录的详情。
      try {
        const latest = await readVehicle(session,car,'inspection')
        return [{ ...latest, title:'最近一次车检' }] as Readings[K]
      } catch (e) {
        if (e instanceof ApiError && e.code === 'EMPTY') return [] as Readings[K]
        throw e
      }
    }
    case 'check':
      if (!query.id) throw new ApiError('缺少检测编号')
      params.checkId = query.id
      routes = [['POST','/dg/app/api/check/details']]; break
    case 'pressure': routes = [['GET','/dg/app/api/check/pressure-health']]; break
    case 'balance': routes = [['GET','/app2/api/mall/digital/balance'],['GET','/app2/api/mall/digital/balance/app']]; break
    case 'day': case 'month': return await loadReport(session,car,name === 'day',date,!!query.date) as Readings[K]
    case 'trend': params.queryType = '1'; routes = [['GET','/app2/api/car-report/car-energy-trend']]; break
    case 'maintenance': routes = [['GET','/mt/uc/api/maintenance/next']]; break
    case 'history':
      Object.assign(params,maintenanceIds.get(car), { currentPage: page, pageSize:'20' })
      routes = [['GET','/mt/uc/api/maintenance/history']]; break
    case 'messages':
      delete params.carId
      Object.assign(params, { page, limit:'20' })
      routes = [['POST','/appserver/api/information/pageReceiverInfo']]; break
    case 'media': routes = [['POST','/appserver/api/file/getMediaFilesByUserIdAndCarId'], ['GET','/app2/api/file/cloud']]; break
    case 'keyShares':
      routes = [['GET','/app2/api/v2/car/users'],['GET','/app2/api/car/users']]; break
    case 'shares': case 'shareHistory': {
      if (!sharedPermissions.has(car)) {
        try { await readVehicle(session,car,'permissions') }
        catch (e) { if (!(e instanceof ApiError) || e.code !== '40005') throw e }
      }
      const ids = sharedPermissions.get(car)
      if (name === 'shareHistory') {
        Object.assign(params,ids)
        routes = [['POST','/app2/api/v2/car/users-history']]
      } else if (ids?.sharedPermId) {
        params.sharedPermId = ids.sharedPermId
        routes = [['GET','/app2/api/v2/car/getSharerInfo'],['GET','/app2/api/car/sharerInfo']]
      } else routes = [['GET','/app2/api/car/users'],['GET','/app2/api/v2/car/users']]
      break
    }
    case 'cities':
      delete params.carId
      routes = [['POST','/appserver/api/violation/getCityList']]; break
    case 'violations':
      if (!query.cityId || !query.authorization) throw new ApiError('违章查询需城市和车主专项授权')
      delete params.carId
      Object.assign(params,{carid:car.id,cityid:query.cityId,authcode:query.authorization})
      routes = [['POST','/appserver/api/violation/getCarWarnByAuth']]; break
    default: throw new ApiError('不支持此查询')
  }
  for (const [index,[method,path]] of routes.entries()) {
    try {
      if (name === 'permissions' && index === 1) {
        const sharedPermId = sharedPermissions.get(car)?.sharedPermId
        if (sharedPermId) params.sharedPermId = sharedPermId
      }
      const raw = name === 'protocol' && method === 'POST'
        ? await request(method,path,{},session,car.isNev,undefined,{carId:car.id})
        : await request(method,path,{...params},session,car.isNev)
      if (name === 'media' && index === 0 && !parsers.media(raw).length) continue
      if (name === 'plans') {
        const result = parsers.plans(raw,protocol)
        if (result.protocol === 'TLV') planAccess.set(car,{session,plans:new Set(result.entries.map(item=>item.id)),tasks:new Set(result.entries.map(item=>item.task))})
        else planAccess.delete(car)
        return result as Readings[K]
      }
      if (name === 'planHistory' || name === 'plan') {
        const result = name === 'planHistory' ? parsers.planHistory(raw) : parsers.plan(raw)
        for (const item of Array.isArray(result) ? result : [result]) if (item.task) access?.tasks.add(item.task)
        return result as Readings[K]
      }
      if (name === 'permissions') {
        sharedPermissions.set(car,{...sharedPermissions.get(car),...(record(raw) ? sharingIds(raw) : {})})
        const permissions = parsers.permissions(raw)
        if (!permissions.length && index === 0 && record(raw) && raw.success === true &&
          !['permissions','perms','permList','list'].some(key => key in raw)) continue
        return permissions as Readings[K]
      }
      if (name === 'shares' || name === 'shareHistory' || name === 'keyShares') {
        const users = sharing(raw,!!params.sharedPermId,name === 'keyShares')
        if (!users.length && index < routes.length-1) continue
        return users as Readings[K]
      }
      if (name === 'inspection') {
        const result = parsers.inspection(raw)
        if (!result.id && !result.date && !result.status && !result.items.length && result.score == null && result.normal == null && result.abnormal == null) {
          if (index < routes.length-1) continue
          throw new ApiError('暂无车检结果','EMPTY')
        }
        return result as Readings[K]
      }
      if (name === 'protocol') {
        const detected = parsers.protocol(raw)
        if (detected || path === '/app2/api/car/detail') return detected as Readings[K]
        routes.splice(index+1, routes.length, ['GET','/app2/api/car/detail'])
        continue
      }
      if (name === 'location') return parsers.location(raw,params.mapType) as Readings[K]
      return parsers[name](raw) as Readings[K]
    } catch (e) {
      if (!(e instanceof ApiError)) throw e
      if (name === 'permissions' && e.message === '没有匹配项') {
        if (index === 0) continue
        throw new ApiError('未查到车辆权限记录，无法判断车控支持范围','PERMISSIONS_NOT_FOUND')
      }
      if (name === 'protocol' && e.code === '40005' && index === routes.length - 1) {
        if (path === '/app2/api/car/detail') return '' as Readings[K]
        routes.push(['GET','/app2/api/car/detail'])
      }
      if (e.code !== '40005' || index === routes.length - 1) throw e
    }
  }
  throw new ApiError('暂无数据')
}
