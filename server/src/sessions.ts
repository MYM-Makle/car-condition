import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Session } from '../../mobile/src/changan.ts'

function dpapi(action: 'Protect' | 'Unprotect', input: Buffer) {
  const script = [
    "$ErrorActionPreference='Stop'",
    'Add-Type -AssemblyName System.Security',
    '$bytes=[Convert]::FromBase64String([Console]::In.ReadToEnd())',
    '$result=[Security.Cryptography.ProtectedData]::'+action+'($bytes,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)',
    '[Console]::Write([Convert]::ToBase64String($result))',
  ].join(';')
  const shell = join(process.env.SystemRoot!, 'System32/WindowsPowerShell/v1.0/powershell.exe')
  const output = execFileSync(shell,['-NoProfile','-NonInteractive','-Command',script],{
    input:input.toString('base64'),encoding:'utf8',windowsHide:true,timeout:10000,stdio:['pipe','pipe','ignore'],
  })
  if (!output) throw new Error('Windows 会话保护不可用')
  return Buffer.from(output,'base64')
}

export function restoreSessions(file:string): [string,Session][] {
  if (!existsSync(file)) return []
  try {
    const entries:[string,Session][] = JSON.parse(dpapi('Unprotect',readFileSync(file)).toString('utf8'))
    const valid = entries.filter(([id,session]) => /^[a-f0-9-]{36}$/.test(id) && typeof session.token === 'string' && session.token &&
      typeof session.deviceId === 'string' && session.deviceId && Number.isFinite(session.expiresAt) && session.expiresAt > Date.now())
    if (valid.length !== entries.length) persistSessions(file,valid)
    return valid
  } catch {
    console.warn('无法恢复本机加密会话，请重新登录')
    return []
  }
}

export function persistSessions(file:string, entries:[string,Session][]) {
  if (!entries.length) return rmSync(file,{force:true})
  const encrypted = dpapi('Protect',Buffer.from(JSON.stringify(entries)))
  mkdirSync(dirname(file),{recursive:true})
  const temp = file+'.'+randomUUID()+'.tmp'
  try {
    writeFileSync(temp,encrypted,{flag:'wx',mode:0o600})
    renameSync(temp,file)
  } finally {
    rmSync(temp,{force:true})
  }
}
