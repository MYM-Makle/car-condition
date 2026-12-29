export type Session = { token: string; expiresAt: number; deviceId: string; vehicleReady?: boolean }
export type LoginKey = { publicKey: string; enKeyId: string }
export type EncryptedLogin = { ciphertext: string; enKeyId: string }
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

export async function request(method: 'GET' | 'POST', path: string, params: Record<string, string>, session?: Session, isNev = false): Promise<unknown> {
  const headers: Record<string, string> = { 'vcs-app-id': 'uni', 'Content-Type': 'application/json' }
  if (session) {
    if (session.expiresAt <= Date.now()) throw new ApiError('登录已过期，请重新登录', '2')
    headers['X-VCS-User-Token'] = session.token
    Object.assign(params, { token: session.token, deviceId: session.deviceId, isNev: isNev ? '1' : '0' })
  }
  const url = `https://m.iov.changan.com.cn${path}`
  let status: number, data: unknown
  try {
    if (typeof window === 'undefined') {
      const response = await fetch(`${url}?${new URLSearchParams(params)}`, {
        method, headers, redirect: 'error', signal: AbortSignal.timeout(15000), body: method === 'POST' ? '{}' : undefined,
      })
      status = response.status
      data = await response.json().catch(() => null)
    } else {
      const { CapacitorHttp } = await import('@capacitor/core')
      const response = await CapacitorHttp.request({
        method, url, params, headers, data: method === 'POST' ? {} : undefined,
        disableRedirects: true, connectTimeout: 15000, readTimeout: 15000, responseType: 'json',
      })
      status = response.status
      data = response.data
    }
  } catch { throw new ApiError('请求未完成，请检查网络后重试') }
  if (status === 401) throw new ApiError('登录已过期，请重新登录', '2')
  if (status === 403) throw new ApiError(session ? '暂无该车辆的查询权限' : '当前登录方式不可用，请使用短信验证码', '403')
  if (status === 429) throw new ApiError('操作频繁，请稍后再试')
  if (status >= 500) throw new ApiError('车辆服务暂不可用，请稍后重试')
  if (!record(data)) throw new ApiError('服务返回格式异常')
  const code = String(data.code ?? '')
  if (status >= 200 && status < 300 && code === '0' && data.success !== false) return 'data' in data ? data.data : data
  if (code === '2' || code === '46000') throw new ApiError('登录已过期，请重新登录', code)
  if (code === '1005') throw new ApiError('账号已在其他设备登录，请重新登录', code)
  if (code === '40005') throw new ApiError(session ? '当前车型暂不支持该查询' : '当前登录方式不可用，请尝试短信验证码', code)
  if (code === '4' && session) throw new ApiError('当前账号无权查询该车辆信息', '403')
  const message = text(data.msg) || text(data.message)
  const safeMessage = /^[\u4e00-\u9fa5，。！、：\s]{2,60}$/.test(message) ? message : ''
  throw new ApiError(safeMessage || (session ? '查询失败，请稍后重试' : '请检查登录信息后重试'), code)
}

export async function sendCode(mobile: string) {
  await request('POST', '/app2/api/user/login/code', { mobile })
}

export async function loginKey(mobile: string): Promise<LoginKey> {
  const data = await request('GET','/app2/api/security/key',{mobile})
  const key = record(data) ? data.publicKey ?? data.key : data
  const publicKey = text(key).replace(/-----[A-Z ]+-----|\s/g,'')
  if (!/^[A-Za-z0-9+/]{160,1024}={0,2}$/.test(publicKey)) throw new ApiError('未获取到有效登录公钥，请使用验证码登录')
  const id = record(data) ? data.enKeyId ?? data.keyId : null
  return { publicKey, enKeyId:id == null ? '1' : String(id) }
}

export async function login(mobile: string, credential: string | EncryptedLogin, deviceId: string): Promise<Session> {
  const data = typeof credential === 'string'
    ? await request('POST', '/app2/api/oauth2login/token/stageOne', { mobile, vercode:credential })
    : await request('POST', '/app2/api/oauth2login/token/stageOne', { mobile, enKeyId:credential.enKeyId, password:credential.ciphertext })
  if (!record(data)) throw new ApiError('未获取到登录信息')
  const token = text(data.access_token) || text(data.token)
  const seconds = numberOf(data.expires_in)
  if (!token || !seconds || seconds < 0 || String(data.result_code ?? 0) !== '0') {
    throw new ApiError(typeof credential === 'string' ? '登录失败，请重新获取验证码' : '密码登录未完成，请尝试验证码登录')
  }
  return { token, expiresAt: Date.now() + seconds * 1000, deviceId }
}

// 部分车型的车联网会话由用户信息接口签发，老版本只返回第一阶段的登录会话。
export async function vehicleSession(session: Session): Promise<Session> {
  if (session.vehicleReady) return session
  try {
    const info = await request('GET','/app2/api/v2/user/info',{},session)
    if (record(info) && text(info.token)) return { ...session, token:text(info.token), vehicleReady:true }
  } catch (error) {
    if (!(error instanceof ApiError) || ['2','46000','1005','403'].includes(error.code)) throw error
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
  const values = {
    locked: status('lockStatus'), doors: openings('doorStatus', doorSides), windows: openings('windowStatus', windowSides),
    headlights: status('lowBeam'), positionLights: status('positionLight'), charging: status('chargeStatus'),
    sunroof: status('dormerStatus') ?? status('sunroof'), trunk: status('trunkStatus') ?? status('trunk'),
    engine: status('engineStatus'), ac: status('acStatus'), hood: status('hood'),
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

export type Condition = ReturnType<typeof parseCondition>

export async function getCondition(session: Session, car: Vehicle): Promise<Condition> {
  const carId = car.id
  for (const method of ['GET', 'POST'] as const) {
    try {
      return parseCondition(await request(method, '/app2/api/car/data', { carId, keys: '*' }, session, car.isNev))
    } catch (error) {
      if (!(error instanceof ApiError) || error.code !== '40005') throw error
    }
  }
  return parseCondition(await request('POST', '/appserver/api/index/getCarData', { carId }, session, car.isNev))
}
