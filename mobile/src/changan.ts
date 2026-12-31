export type Session = {
  token: string; expiresAt: number; deviceId: string; vehicleReady?: boolean
  refreshToken?: string; clientId?: string; accessExpiresAt?: number
  loginDiagnostics?: { stageOne:string[]; userInfo?:string[]; reason:string }
  persist?: () => void | Promise<void>
}
export type Vehicle = { id: string; name: string; plate: string; modelPlate?: string; trim: string; isNev: boolean; vinSuffix?: string }
// 维保请求需要的车辆标识只随当前列表保存在内存，不进入页面数据或后端响应。
export const maintenanceIds = new WeakMap<Vehicle,Record<string,string>>()
export const sharedPermissions = new WeakMap<Vehicle,{ sharedPermId?:string; sharePermId?:string }>()

// sharedPermId 标识收到的授权，sharePermId 不能用来判定当前账号是被分享人。
export function sharingIds(row: Record<string,unknown>) {
  const ids: { sharedPermId?:string; sharePermId?:string } = {}
  for (const name of ['sharedPermId','sharePermId'] as const) {
    const value = row[name]
    const id = Number.isSafeInteger(value) ? String(value) : text(value)
    if (id && id !== '0') ids[name] = id
  }
  return ids
}

export class ApiError extends Error {
  code: string
  constructor(message: string, code = '') {
    super(message)
    this.code = code
  }
}

type Fields = Record<string, unknown>
export function record(value: unknown): value is Fields {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

export function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

export function numberOf(value: unknown): number | null {
  if (typeof value !== 'number' && !/^-?\d+(\.\d+)?$/.test(text(value))) return null
  return Number.isFinite(Number(value)) ? Number(value) : null
}

function loginMessage(data: Fields, params: Record<string,string>) {
  let message = text(data.result_msg) || text(data.result_message) || text(data.error_description) ||
    text(data.message) || text(data.msg) || text(data.errorMessage) || text(data.errorMsg) || text(data.error)
  for (const value of [params.mobile,params.phone,params.vercode,params.password,params.deviceId,text(data.access_token),text(data.refresh_token),text(data.token)]) {
    if (value) message = message.replaceAll(value,'***')
  }
  return message.replace(/\b1[3-9]\d{9}\b/g,'***').replace(/((?:password|access_token|refresh_token|token|vercode|authCode)\s*[:=]\s*)[^\s,，;]+/gi,'$1***')
}

const loginFields = ['code','success','message','msg','result_code','status_code','openid','token','access_token','accessToken',
  'expires_in','expiresIn','refresh_token','refreshToken','client_id','clientId','refresh_expires_in','refreshExpiresIn','token_type','scope']

function responseFields(outer:Fields) {
  const fields = loginFields.filter(key=>Object.hasOwn(outer,key))
  const inner = outer.data
  if (record(inner)) fields.push(...loginFields.filter(key=>Object.hasOwn(inner,key)).map(key=>'data.'+key))
  return fields
}

const refreshPath = '/cac/api/v1/oauth2/refresh_token'
const refreshing = new WeakMap<Session,Promise<void>>()
const readPosts = new Set([
  '/app2/api/car/data','/appserver/api/index/getCarData','/appserver/api/cardata/getCarLocation',
  '/app2/api/car-report/get-status','/app2/api/trajectory/status','/app2/api/v2/car/users-history',
  '/appserver/api/carcheck/getCheckResult','/appserver/api/carcheck/getAllCheckItem',
  '/dg/app/api/check/result','/dg/app/api/check/list','/dg/app/api/check/details',
  '/appserver/api/information/pageReceiverInfo','/appserver/api/file/getMediaFilesByUserIdAndCarId',
  '/app-apigw/vot-connect-conf-center/api/device/appGetCarConfFunc',
  '/api/car/getControlInfoByTaskId','/api/car/getControlInfo',
])

async function renew(session: Session) {
  const pending = refreshing.get(session)
  if (pending) return pending
  const {refreshToken,clientId} = session
  if (!refreshToken || !clientId || session.expiresAt <= Date.now()) throw new ApiError('登录有效期已到，请重新登录','2')
  const task = (async () => {
    const data = await send('POST',refreshPath,{},undefined,false,{client_id:clientId,refresh_token:refreshToken})
    if (!record(data)) throw new ApiError('续期响应格式异常','REFRESH_FAILED')
    const token = text(data.access_token) || text(data.accessToken)
    const seconds = numberOf(data.expires_in ?? data.expiresIn)
    if (!token || !seconds || seconds < 0 || session.expiresAt <= Date.now()) throw new ApiError('未取得有效的续期信息','REFRESH_FAILED')
    session.token = token
    session.accessExpiresAt = Date.now()+seconds*1000
    session.refreshToken = text(data.refresh_token) || text(data.refreshToken) || refreshToken
    try { await session.persist?.() }
    catch { throw new ApiError('无法加密保存续期信息，请重新登录','2') }
  })()
  refreshing.set(session,task)
  try { await task } finally { refreshing.delete(session) }
}

export async function request(method: 'GET' | 'POST', path: string, params: Record<string, string>, session?: Session, isNev = false, form?: Record<string,string>, json?: Fields): Promise<unknown> {
  const run = () => send(method,path,params,session,isNev,form,json)
  if (!session?.refreshToken || !session.clientId) return run()
  const pending = refreshing.get(session)
  if (pending || (session.accessExpiresAt ?? session.expiresAt) <= Date.now()) {
    await (pending ?? renew(session))
    return run()
  }
  const original = session.token
  try { return await run() } catch (error) {
    if (!(error instanceof ApiError) || !['2','46000'].includes(error.code)) throw error
    const active = refreshing.get(session)
    if (active) await active
    else if (session.token === original) await renew(session)
    if (method !== 'GET' && !readPosts.has(path)) throw new ApiError('登录已续期，未重发操作，请先核实执行结果','CONTROL_UNKNOWN')
    return run()
  }
}

async function send(method: 'GET' | 'POST', path: string, params: Record<string, string>, session?: Session, isNev = false, form?: Record<string,string>, json?: Fields): Promise<unknown> {
  const controlForm = form && session
  const encoded = form ? new URLSearchParams(form).toString() : undefined
  const headers: Record<string, string> = { 'vcs-app-id': 'uni', 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' }
  if (session) {
    if (session.expiresAt <= Date.now()) throw new ApiError('登录有效期已到，请重新登录', '2')
    headers['X-VCS-User-Token'] = session.token
    params = { ...params, token: session.token, deviceId: session.deviceId, isNev: isNev ? '1' : '0' }
  }
  const url = `https://m.iov.changan.com.cn${path}`
  let status: number, data: unknown
  try {
    if (typeof window === 'undefined') {
      const response = await fetch(`${url}?${new URLSearchParams(params)}`, {
        method, headers, redirect: 'error', signal: AbortSignal.timeout(controlForm ? 8000 : 15000), body: encoded ?? (method === 'POST' ? JSON.stringify(json ?? {}) : undefined),
      })
      status = response.status
      data = await response.json().catch(() => null)
      if ('traceVehiclePermissions' in globalThis && (path === '/app2/api/car/perms' || path === '/app2/api/v2/car/perms')) {
        const shape = (value: unknown, depth = 0): unknown => {
          if (value == null || depth >= 5) return value === null ? null : typeof value
          if (Array.isArray(value)) return { count:value.length, first:shape(value[0],depth+1) }
          if (!record(value)) return typeof value
          return Object.fromEntries(Object.keys(value).filter(key => /^[A-Za-z_]{1,48}$/.test(key) &&
            !/token|secret|phone|mobile|vin|plate|password|device|account|user|cookie/i.test(key)).slice(0,40).map(key => {
            const field = value[key]
            if (key === 'code' && (/^(car_[a-z_]+|basic)$/.test(String(field)) || (!depth && /^-?\d{1,6}$/.test(String(field))))) return [key,field]
            if (typeof field === 'boolean' && ['success','enabled','authorized'].includes(key)) return [key,field]
            return [key,shape(field,depth+1)]
          }))
        }
        console.info('[permissions]',path,status,JSON.stringify(shape(data)))
      }
    } else {
      const { CapacitorHttp } = await import('@capacitor/core')
      const response = await CapacitorHttp.request({
        method, url, params, headers, data: encoded ?? (method === 'POST' ? json ?? {} : undefined),
        disableRedirects: true, connectTimeout: 15000, readTimeout: 15000, responseType: 'json',
      })
      status = response.status
      data = response.data
    }
  } catch (cause) {
    const timeout = cause instanceof Error && /timeout|timed out/i.test(cause.name+' '+cause.message)
    if (timeout) throw new ApiError(controlForm ? '本地请求长安服务超时，请先核实车况，勿重复操作' : '请求长安服务超时，请稍后重试','NETWORK_TIMEOUT')
    throw new ApiError(controlForm ? '网络中断，请先核实车况，勿重复操作' : '请求未完成，请检查网络后重试','NETWORK_ERROR')
  }
  if (path === refreshPath) {
    const outer = record(data) ? data : {}
    const inner = record(outer.data) ? outer.data : outer
    const code = String(outer.code ?? '0')
    if (status < 500 && status !== 429) {
      if (code === '1005') throw new ApiError('账号已在其他设备登录，请重新登录','1005')
      if (outer.error === 'invalid_grant' || inner.error === 'invalid_grant' || ['2','46000'].includes(code)) {
        throw new ApiError('登录授权已失效，请重新登录','2')
      }
      if (status >= 200 && status < 300 && ['0','000000'].includes(code) && outer.success !== false && !outer.error && !inner.error && String(inner.result_code ?? 0)==='0') return inner
    }
    throw new ApiError('登录续期暂未成功，请稍后重试','REFRESH_FAILED')
  }
  if (!session && record(data)) {
    const inner = record(data.data) ? data.data : {}
    const outerFailure = status < 200 || status >= 300 || String(data.code) !== '0' || data.success === false
    const result = String(inner.result_code ?? data.result_code ?? '0')
    if (outerFailure || result !== '0') {
      const fields = form ?? params
      const outerMessage = loginMessage(data,fields)
      const innerMessage = loginMessage(inner,fields)
      const message = outerFailure ? outerMessage || innerMessage : innerMessage || (/^(成功|操作成功|success|ok)$/i.test(outerMessage) ? '' : outerMessage)
      const code = String(outerFailure && data.code != null && String(data.code) !== '0' ? data.code : result !== '0' ? result : status)
      const statusCode = String(inner.status_code ?? data.status_code ?? '')
      throw new ApiError(message || (/^-?\d{1,6}$/.test(statusCode) ? 'status_code='+statusCode : '上游未返回错误说明'),code)
    }
  }
  if (status === 401 && record(data) && String(data.code)==='1005') throw new ApiError('账号已在其他设备登录，请重新登录','1005')
  if (status === 401) throw new ApiError('长安服务拒绝认证（HTTP 401），请重新登录', '2')
  if (status === 403) throw new ApiError(session ? '暂无该车辆的查询权限' : '当前登录方式不可用，请使用短信验证码', '403')
  if (status === 429) throw new ApiError('操作频繁，请稍后再试')
  if (status >= 500) throw new ApiError('车辆服务暂不可用，请稍后重试')
  if (!record(data)) throw new ApiError('服务返回格式异常')
  const code = String(data.code ?? '')
  const protocolQuery = path === '/app-apigw/vot-api-server/api/product/getProtocolTypeByCarId'
  if (status >= 200 && status < 300 && (code === '0' || (protocolQuery && code === '000000')) && data.success !== false) {
    if (path === '/app2/api/v2/user/info' && session?.loginDiagnostics) session.loginDiagnostics.userInfo = responseFields(data)
    if (path === '/app2/api/oauth2login/token/stageOne' && (!('data' in data) || record(data.data))) {
      const inner = record(data.data) ? data.data : data
      return { ...inner, stageFields:responseFields(data),
        client_id:text(inner.client_id) || text(inner.clientId) || text(data.client_id) || text(data.clientId),
        refresh_token:text(inner.refresh_token) || text(inner.refreshToken) || text(data.refresh_token) || text(data.refreshToken),
        refresh_expires_in:inner.refresh_expires_in ?? inner.refreshExpiresIn ?? data.refresh_expires_in ?? data.refreshExpiresIn }
    }
    return 'data' in data ? data.data : data
  }
  if (code === '2' || code === '46000') throw new ApiError('长安服务返回登录失效（'+code+'），请重新登录', code)
  if (code === '1005') throw new ApiError('账号已在其他设备登录，请重新登录', code)
  if (controlForm && code === '1004') throw new ApiError('长安要求额外短信验证，本次操作已停止', code)
  if (controlForm && code === '999') throw new ApiError('车辆有未完成的指令，请先核实车况', code)
  if (code === '40005') throw new ApiError(session ? '当前车型暂不支持该查询' : '当前登录方式不可用，请尝试短信验证码', code)
  if (code === '4' && session) throw new ApiError('当前账号无权查询该车辆信息', '403')
  const message = text(data.msg) || text(data.message)
  if (path==='/app2/api/control/execute' || path==='/app2/api/control/check-pin') checkPinError(message)
  if (protocolQuery && code === 'CMON_1_7_00_001') {
    const reason = message || text(data.errorMessage) || text(data.errorMsg)
    const summary = reason.replace(/[a-zA-Z0-9_./@+-]+/g, word =>
      /^(carId|protocolType|body|request|required|missing|invalid|parameter|is|not|null|empty|must|be|blank|field|type|error|JSON|POST|GET)$/i.test(word) ? word : '…'
    ).slice(0,120)
    throw new ApiError('协议查询 '+method+' · 上游 HTTP '+status+' · '+code+' · '+(summary || '未返回错误说明'),code)
  }
  const safeMessage = /^[\u4e00-\u9fa5，。！、：\s]{2,60}$/.test(message) ? message : ''
  throw new ApiError(safeMessage || (session ? '查询失败，请稍后重试' : '请检查登录信息后重试'), code)
}

export async function sendCode(mobile: string) {
  await request('POST', '/app2/api/user/login/code', { mobile })
}

function parsePublicKey(data: unknown) {
  const key = record(data) ? data.publicKey ?? data.key : data
  const publicKey = text(key).replace(/-----[A-Z ]+-----|\s/g,'')
  if (!/^[A-Za-z0-9+/]{160,1024}={0,2}$/.test(publicKey)) throw new ApiError('未获取到有效加密公钥')
  return publicKey
}

export async function login(mobile: string, vercode: string, deviceId: string): Promise<Session> {
  const data = await request('POST', '/app2/api/oauth2login/token/stageOne', { mobile, vercode })
  if (!record(data)) throw new ApiError('未获取到登录信息')
  const token = text(data.access_token) || text(data.accessToken) || text(data.token)
  const seconds = numberOf(data.expires_in ?? data.expiresIn)
  if (!token || !seconds || seconds < 0) {
    const message = loginMessage(data,{mobile,vercode})
    throw new ApiError(message || (!token ? '登录失败：长安未签发登录令牌' : '登录失败：长安未返回有效的登录期限'),
      !token ? 'SMS_TOKEN_MISSING' : 'SMS_EXPIRY_INVALID')
  }
  const accessExpiresAt = Date.now() + seconds * 1000
  const refreshToken = text(data.refresh_token) || text(data.refreshToken)
  const clientId = text(data.client_id) || text(data.clientId)
  const lifetime = numberOf(data.refresh_expires_in ?? data.refreshExpiresIn)
  const refreshSeconds = lifetime ?? 7*86400
  const missing = []
  if (!refreshToken) missing.push('refresh_token')
  if (!clientId) missing.push('client_id')
  const reason = missing.length ? '未取得有效的 '+missing.join('、') : refreshSeconds <= seconds ?
    (lifetime == null ? '本地 7 天续期上限未超过访问期限' : '续期有效期未超过访问期限') : ''
  const loginDiagnostics = { stageOne:Array.isArray(data.stageFields) ? data.stageFields : [], reason }
  if (reason) return { token, expiresAt:accessExpiresAt, deviceId, loginDiagnostics }
  return { token, deviceId, clientId, refreshToken, accessExpiresAt, expiresAt:Date.now()+refreshSeconds*1000, loginDiagnostics }
}

// 部分车型的车联网会话由用户信息接口签发，老版本只返回第一阶段的登录会话。
export async function vehicleSession(session: Session): Promise<Session> {
  if (session.vehicleReady) return session
  try {
    const info = await request('GET','/app2/api/v2/user/info',{},session)
    if (record(info) && text(info.token)) {
      const seconds = numberOf(info.expires_in)
      const expiresAt = seconds && seconds > 0 ? Date.now() + seconds * 1000 : session.accessExpiresAt ?? session.expiresAt
      const lifetime = session.refreshToken ? {accessExpiresAt:expiresAt} : {expiresAt}
      return { ...session, token:text(info.token), ...lifetime, vehicleReady:true }
    }
  } catch (error) {
    if (!(error instanceof ApiError) || ['2','46000','1005','403','REFRESH_FAILED'].includes(error.code)) throw error
    return session
  }
  return { ...session, vehicleReady:true }
}

export async function getVehicles(session: Session): Promise<Vehicle[]> {
  const data = await request('GET', '/app2/api/v3/user/cars-by-brand-codes', {
    brandCodes: 'CHANGAN,CaNewEnergy,CHANGAN_EV',
  }, session)
  const cars = record(data) ? data.list ?? data.cars ?? data.records : data
  if (!Array.isArray(cars)) throw new ApiError('车辆列表格式异常')
  const vehicles = new Map<string, Vehicle>()
  for (const car of cars) {
    if (!record(car)) continue
    const id = Number.isSafeInteger(car.carId) ? String(car.carId) : text(car.carId)
    if (!id) continue
    const plates = [text(car.plateNumber), text(car.licensePlate)].map(value => value.replace(/[\s·•-]/g, '').toUpperCase())
    const modelPlate = plates.find(value => /^[\u4e00-\u9fa5][A-Z][A-Z0-9]{5,6}$/.test(value))
    const plate = modelPlate || plates[0] || plates[1]
    const vehicle = {
      id, name: text(car.carName) || text(car.seriesName) || `车辆 ${vehicles.size + 1}`,
      plate: plate.length >= 5 ? `${plate.slice(0, 2)} · ***${plate.slice(-2)}` : '',
      modelPlate,
      vinSuffix: text(car.vin).length === 17 ? text(car.vin).slice(-4) : undefined,
      trim: text(car.confName),
      isNev: car.isNev === true || String(car.isNev) === '1' || car.brandCode === 'CHANGAN_EV' || car.brandCode === 'CaNewEnergy',
    }
    const identifiers: Record<string,string> = {}
    if (/^[0-9A-HJ-NPR-Z]{17}$/.test(text(car.vin))) identifiers.vin = text(car.vin)
    if (text(car.xGlobalId)) identifiers.xGlobalId = text(car.xGlobalId)
    maintenanceIds.set(vehicle,identifiers)
    const ids = sharingIds(car)
    if (ids.sharedPermId || ids.sharePermId) sharedPermissions.set(vehicle,ids)
    vehicles.set(id,vehicle)
  }
  if (cars.length && !vehicles.size) throw new ApiError('未获取到有效的车辆编号')
  return [...vehicles.values()]
}

export function parseCondition(data: unknown) {
  if (!record(data)) throw new ApiError('暂未获取到车况')
  const fields: Fields = { ...data }
  if (Array.isArray(data.serviceConditionList)) {
    for (const service of data.serviceConditionList) {
      if (service?.serviceCode !== 'car_condition' || !Array.isArray(service.serviceDetailList)) continue
      for (const detail of service.serviceDetailList) {
        const values = detail?.realTimeCarCondition
        for (const attr of Array.isArray(values) ? values : [values]) {
          if (record(attr) && text(attr.attrCode)) fields[text(attr.attrCode)] = attr.attrValue ?? attr.value
        }
      }
    }
  }
  function status(key: string): boolean | null {
    const value = fields[key]
    if (typeof value === 'boolean') return value
    const n = numberOf(value)
    if (n === 0) return false
    if (n === 1 || (key === 'doorStatus' && n !== null && n > 0)) return true
    return null
  }
  const positions = ['driver', 'passenger', 'leftRear', 'rightRear']
  const doorSides = positions.map(side => status(side + 'Door'))
  const windowSides = positions.map(side => status(side + 'Window'))
  function openings(key: string, sides: (boolean | null)[]) {
    if (sides.includes(true)) return true
    return status(key) ?? (sides.every(v => v === false) ? false : null)
  }
  const tires = ['lf', 'rf', 'lr', 'rr'].map((wheel, index) => {
    const pressure = Array.isArray(fields.tirePressure) ? fields.tirePressure[index] : undefined
    return numberOf((record(pressure) ? pressure.pressure : pressure) ?? fields[wheel + 'TyrePressure'])
  })
  const tireTemps = ['lf', 'rf', 'lr', 'rr'].map((wheel, index) => {
    const entry = Array.isArray(fields.tirePressure) ? fields.tirePressure[index] : undefined
    return numberOf((record(entry) ? entry.temperature : null) ?? fields[wheel + 'TyreTemperature'] ??
      (Array.isArray(fields.tireTemperature) ? fields.tireTemperature[index] : null))
  })
  const air = record(fields.airConditioning) ? fields.airConditioning : {}
  const tenths = numberOf(air.airTemperature ?? fields.airTemperature)
  const target = tenths == null ? numberOf(fields.airConditioningSetTemperature) : tenths / 10
  const values = {
    locked: status('lockStatus'), doors: openings('doorStatus', doorSides), windows: openings('windowStatus', windowSides),
    headlights: status('lowBeam'), positionLights: status('positionLight'), charging: status('chargeStatus'),
    sunroof: status('dormerStatus') ?? status('sunroof'), trunk: status('trunkStatus') ?? status('trunk'),
    engine: status('engineStatus'), ac: status('acStatus') ?? (numberOf(air.acControl) === 1 ? true : numberOf(air.acControl) === 0 ? false : null), hood: status('hood'),
    acTarget: target != null && target >= 14 && target <= 35 ? target : null,
    acFan: numberOf(air.airWind ?? fields.airWind),
    temperature: numberOf(fields.temperature ?? fields.vehicleTemperature),
    outside: numberOf(fields.environmentalTemp),
    fuelRange: numberOf(fields.fuelMiles ?? fields.remainedOilMile), electricRange: numberOf(fields.evMiles),
    mileage: numberOf(fields.totalMileage ?? fields.totalOdometer), voltage: numberOf(fields.batteryVoltage),
    battery: numberOf(fields.batteryPercent),
    fuelPercent: numberOf(fields.fuelPercent ?? fields.oilPercent ?? fields.remainedOilPercent),
    fuelLiters: numberOf(fields.fuelLiters ?? fields.remainedOilLiter),
  }
  if (Object.values(values).every(v => v === null) && tires.every(v => v === null) && tireTemps.every(v => v === null)) {
    throw new ApiError('暂未获取到可识别的车况数据')
  }
  return { ...values, doorSides, windowSides, tires, tireTemps, updated: formatTime(fields.updateTime) }
}

export function formatTime(value: unknown) {
  const raw = typeof value === 'number' ? String(value) : text(value)
  if (!/^\d{10}(\d{3})?$/.test(raw) && !/^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:\d\d)$/.test(raw)) return raw
  const ms = /^\d+$/.test(raw) ? Number(raw) * (raw.length === 10 ? 1000 : 1) : Date.parse(raw)
  if (!Number.isFinite(ms)) return ''
  return new Date(ms+28800000).toISOString().slice(0,16).replace('T',' ')
}

export type Condition = ReturnType<typeof parseCondition> & { simulatedSlit?: boolean }
export const windowCommands = [
  { command:'OpenWindow', label:'开窗', patch:{ windows:true, simulatedSlit:false } },
  { command:'CloseWindow', label:'关窗', patch:{ windows:false, simulatedSlit:false } },
  { command:'WindowSlit', label:'车窗留缝', patch:{ windows:true, simulatedSlit:true } },
  { command:'OpenDormer', label:'天窗翘起', patch:{ sunroof:true } },
  { command:'CloseDormer', label:'关闭天窗', patch:{ sunroof:false } },
] as const

export const pairedCommands = {
  locked: [
    { command:'LockDoor', label:'闭锁车门', patch:{ locked:true } },
    { command:'UnLockDoor', label:'解锁车门', patch:{ locked:false } },
  ],
  engine: [
    { command:'OpenEngine', label:'远程启动', patch:{ engine:true } },
    { command:'CloseEngine', label:'远程熄火', patch:{ engine:false } },
  ],
  trunk: [
    { command:'OpenTrunk', label:'打开后备箱', patch:{ trunk:true } },
    { command:'CloseTrunk', label:'关闭后备箱', patch:{ trunk:false } },
  ],
} as const
export const vehicleCommands = [...windowCommands, ...pairedCommands.locked, ...pairedCommands.engine, ...pairedCommands.trunk]

export async function vehicleControlKey(session: Session, car: Vehicle) {
  const data = await request('GET','/app2/api/security/key',{},session,car.isNev)
  return parsePublicKey(data)
}

function checkPinError(message:string) {
  if (/(?:车控密码|控车密码|车控码|控车码|安全密码|PIN码?|密码)(?:输入|校验|验证)?(?:有误|错误|不正确|不匹配)|(?:invalid|incorrect|wrong) pin\b/i.test(message)) {
    throw new ApiError('长安返回车控密码错误，请重新输入','PIN_INVALID')
  }
}

export function controlReceipt(value:unknown, taskId:string) {
  if (!record(value) || (value.taskId != null && String(value.taskId)!==taskId)) return false
  const status = (text(value.handleStatus) || text(value.status)).toLowerCase()
  const code = String(value.handleCode ?? value.errorCode ?? value.resultCode ?? value.code ?? '').trim()
  const failed = ['failed','fail','failure','runfailure','timeout','error','rejected','cancelled'].includes(status)
  const terminal = status==='completed' || (status==='success' && value.finish===true)
  if (!failed && (!terminal || value.finish===false)) return false
  if (!failed && value.success!==false && (code==='0' || (!code && status==='success'))) return true
  if (!failed && !code && value.success!==false) return false
  const reasons = [value.failReason,value.failureReason,value.errorMsg,value.handleMsg,value.handleMessage,value.handleDesc,
    value.msg,value.message,value.handleStatusDesc,value.statusDesc].map(text).filter(item=>item && !/^(成功|操作成功|success|ok|completed)$/i.test(item))
  const reason = reasons.find(item=>!/^(失败|控制失败|执行失败|操作失败|failed|error)$/i.test(item)) || reasons[0]
  for (const message of reasons) checkPinError(message)
  const safe = reason?.replace(/[A-Za-z0-9_+/@.=-]{12,}|\d{6,}/g,'…').replace(/\s+/g,' ').slice(0,120)
  const suffix = /^[-\w.]{1,24}$/.test(code) && code!=='0' ? '（错误码：'+code+'）' : ''
  throw new ApiError((safe || (status==='timeout'?'车端报告执行超时':'车辆执行失败，未返回具体原因'))+suffix,'CONTROL_FAILED')
}

export async function waitForReceipt(id:string, query:()=>Promise<unknown>, interval=900) {
  const deadline = Date.now()+30000
  let networkError = false
  for (let attempt=0; attempt<22; attempt++) {
    const remaining = deadline-Date.now()
    if (remaining<=0) break
    await new Promise(resolve=>setTimeout(resolve,Math.min(remaining,attempt<10 ? interval : 2000)))
    try {
      const receipt = await query()
      networkError = false
      if (controlReceipt(receipt,id)) return {completed:true}
    } catch (cause) {
      if (!(cause instanceof ApiError) || !['NETWORK_TIMEOUT','NETWORK_ERROR'].includes(cause.code)) throw cause
      networkError = true
    }
  }
  throw new ApiError((networkError?'本地网络异常，未能读取回执':'本地等待回执超时（约 30 秒）')+'，执行结果未知，请核实车况，勿重复操作','CONTROL_UNKNOWN')
}

export async function executeVehicleCommand(session: Session, car: Vehicle, command: string, ciphertext: string) {
  if (!vehicleCommands.some(item => item.command === command) || ciphertext.length % 4 !== 0 || !/^[A-Za-z0-9+/]{170,684}={0,2}$/.test(ciphertext) ||
    ![128,256,384,512].includes(atob(ciphertext).length)) throw new ApiError('车控参数无效')
  const carId = car.id
  const proof = await request('POST','/app2/api/control/createPinVerifyCode',{},session,car.isNev,{carId})
  const pinVerifyCode = text(record(proof) ? proof.data : proof)
  if (!pinVerifyCode) throw new ApiError('未取得本次车控授权，未发送指令')
  const result = await request('POST','/app2/api/control/execute',{},session,car.isNev,{carId,cmd:command,pin:ciphertext,pinVerifyCode})
  const taskId = record(result) ? result.taskId : null
  const id = Number.isSafeInteger(taskId) ? String(taskId) : text(taskId)
  if (!id) throw new ApiError('未收到任务编号，结果未知，请核实车况')
  let legacy = false
  return waitForReceipt(id,async()=>{
    let receipt:unknown
    if (!legacy) {
      try {
        receipt = await request('POST','/api/car/getControlInfoByTaskId',{},session,car.isNev,{carId,taskId:id})
        legacy = !record(receipt) || (!receipt.status && !receipt.handleStatus && receipt.finish==null)
      } catch (cause) {
        if (!(cause instanceof ApiError) || cause.code!=='40005') throw cause
        legacy = true
      }
    }
    if (legacy) receipt = await request('POST','/api/car/getControlInfo',{},session,car.isNev,{carId,id})
    return receipt
  })
}

export async function getCondition(session: Session, car: Vehicle): Promise<Condition> {
  const carId = car.id
  for (const method of ['GET', 'POST'] as const) {
    try {
      return parseCondition(await request(method, '/app2/api/car/data', { carId, keys: '*' }, session, car.isNev))
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== '40005') throw error
    }
  }
  try {
    return parseCondition(await request('POST', '/appserver/api/index/getCarData', { carId }, session, car.isNev))
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== '40005') throw error
  }
  return parseCondition(await request('GET','/app-apigw/vot-vrtm-car-condition/api/car/condition/latest/get',{carId,keys:'*'},session,car.isNev))
}
