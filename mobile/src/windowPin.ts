import { Capacitor, registerPlugin } from '@capacitor/core'
import { SecureStorage } from '@aparajita/capacitor-secure-storage'
import { ApiError } from './changan.ts'

const android = Capacitor.getPlatform()==='android'
const storageName = 'vehiclePinV2'
const ownerKey = 'eadoPinOwner'
const legacyVault = registerPlugin<{clear():Promise<void>}>('WindowPin')

type BrowserPin = { scope:string; key:CryptoKey; iv:Uint8Array<ArrayBuffer>; encrypted:ArrayBuffer }

async function browserPin(change?:BrowserPin | null) {
  return new Promise<BrowserPin | undefined>((resolve,reject)=>{
    const open = indexedDB.open(storageName,1)
    open.onupgradeneeded = ()=>open.result.createObjectStore('vault')
    open.onerror = ()=>reject(open.error)
    open.onsuccess = ()=>{
      const database = open.result
      const transaction = database.transaction('vault',change===undefined?'readonly':'readwrite')
      database.close()
      transaction.onabort = ()=>reject(transaction.error)
      const store = transaction.objectStore('vault')
      const request = change===undefined ? store.get('current') : change===null ? store.delete('current') : store.put(change,'current')
      transaction.oncomplete = ()=>resolve(change===undefined ? request.result : undefined)
    }
  })
}

export async function bindPinOwner(mobile:string,expiresAt:number) {
  try {
    const digest = await crypto.subtle.digest('SHA-256',new TextEncoder().encode('eado:pin:'+mobile))
    const owner = Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')
    localStorage.setItem(ownerKey,JSON.stringify({owner,expiresAt}))
  } catch { return }
}

export function pinScope(expiresAt:number,carId:string) {
  try {
    const binding = JSON.parse(localStorage.getItem(ownerKey) || 'null')
    if (binding?.expiresAt===expiresAt && /^[a-f0-9]{64}$/.test(binding.owner)) return binding.owner+':'+carId
  } catch { return expiresAt+':'+carId }
  return expiresAt+':'+carId
}

export async function pinStatus(scope:string) {
  if (android) return await SecureStorage.getItem(storageName+'Scope')===scope ? 'saved' : 'available'
  if (!globalThis.crypto?.subtle || !globalThis.indexedDB) return 'unavailable'
  return (await browserPin())?.scope===scope ? 'saved' : 'available'
}

export async function forgetPin() {
  if (!android) {
    if (globalThis.indexedDB) await browserPin(null)
    return
  }
  await Promise.all([SecureStorage.removeItem(storageName),SecureStorage.removeItem(storageName+'Scope'),
    SecureStorage.removeItem('windowPin'),legacyVault.clear()])
}

export async function rememberPin(scope:string,pin:string) {
  if (!/^\d{6}$/.test(pin)) throw new ApiError('车控码格式错误')
  if (android) {
    await Promise.all([SecureStorage.removeItem('windowPin'),legacyVault.clear()])
    await SecureStorage.setItem(storageName,JSON.stringify({scope,pin}))
    await SecureStorage.setItem(storageName+'Scope',scope)
    return
  }
  const key = await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const additionalData = new TextEncoder().encode(scope)
  const encrypted = await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData},key,new TextEncoder().encode(pin))
  await browserPin({scope,key,iv,encrypted})
}

export async function savedPin(scope:string):Promise<string> {
  try {
    if (android) {
      const saved = JSON.parse(await SecureStorage.getItem(storageName) || 'null')
      if (saved?.scope===scope && /^\d{6}$/.test(saved.pin)) return saved.pin
    } else {
      const saved = await browserPin()
      if (saved?.scope===scope) {
        const additionalData = new TextEncoder().encode(scope)
        const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:saved.iv,additionalData},saved.key,saved.encrypted)
        const pin = new TextDecoder().decode(plain)
        new Uint8Array(plain).fill(0)
        if (/^\d{6}$/.test(pin)) return pin
      }
    }
  } catch {
    throw new ApiError('本机安全存储不可用，未发送指令','PIN_UNAVAILABLE')
  }
  throw new ApiError('未保存当前车辆的车控码','PIN_UNAVAILABLE')
}
