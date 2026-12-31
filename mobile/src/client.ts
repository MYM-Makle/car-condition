import { ApiError, record, text, type Session } from './changan.ts'
import type { Resource } from './readings.ts'

export const gateway = import.meta.env.MODE === 'gateway'
export type WebSession = { demo: boolean; expiresAt: number; renewable?: boolean; loginDiagnostics?:Session['loginDiagnostics'] }
export type Account = Session | WebSession

export async function api<T>(path: string, body?: object): Promise<T> {
  const controller = new AbortController()
  const control = path.endsWith('/window-control')
  const timer = window.setTimeout(() => controller.abort(), control ? 90000 : 50000)
  try {
    const response = await fetch('/api/'+path, {
      method: body ? 'POST' : 'GET', credentials:'same-origin', cache:'no-store', redirect:'error', signal:controller.signal,
      headers: { 'X-Eado-Client':'mobile', 'Content-Type':'application/json' }, body:body && JSON.stringify(body),
    })
    const result = await response.json().catch(() => null)
    if (!response.ok) {
      const error = record(result) ? result : {}
      throw new ApiError(text(error.message) || '查询失败',response.status === 401 && !path.startsWith('auth/') ? '2' : text(error.code))
    }
    if (result == null) throw new ApiError('车辆服务返回格式异常')
    return result
  } catch (e) {
    if (e instanceof ApiError) throw e
    if (control) throw new ApiError((controller.signal.aborted?'本地 H5 等待服务超时':'本地 H5 与服务连接中断')+'，请核实车况，勿重复操作','CONTROL_UNKNOWN')
    throw new ApiError('无法连接车辆服务，请稍后重试')
  } finally {
    clearTimeout(timer)
  }
}

export function endpoint(name: Resource | 'condition', vehicleId: string) {
  const id = encodeURIComponent(vehicleId)
  switch (name) {
    case 'trips': return `trips/${id}`
    case 'trip': return `trips/${id}/detail`
    case 'diagnosis': return `diagnosis/${id}`
    case 'check': return `diagnosis/${id}/details`
    case 'day': case 'month': case 'trend': return `reports/${id}/${name}`
    default: return `vehicles/${id}/${name}`
  }
}
