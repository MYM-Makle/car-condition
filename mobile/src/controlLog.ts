export type ControlLog = {
  label:string
  time:string
  state:'成功'|'失败'|'待确认'|'模拟'
  reason:string
}

export function loadControlLog(key:string):ControlLog[] {
  const entries:unknown = JSON.parse(localStorage.getItem(key) || '[]')
  if (!Array.isArray(entries)) return []
  return entries.filter(entry=>entry && typeof entry.label==='string' && typeof entry.time==='string' &&
    typeof entry.reason==='string' && ['成功','失败','待确认'].includes(entry.state)).slice(0,50)
}
