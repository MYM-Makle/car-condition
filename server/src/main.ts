import { createApp } from './api.js'
import { homedir } from 'node:os'
import { join } from 'node:path'

const demo = process.argv.includes('--demo')
const sessionFile = process.platform === 'win32' ? join(process.env.LOCALAPPDATA || join(homedir(),'AppData/Local'),'EadoCloud','sessions.dpapi') : ''
const app = await createApp(demo,sessionFile)
app.enableShutdownHooks()
await app.listen(demo ? 4175 : 4174,'127.0.0.1')
console.log(`${demo ? '模拟联调' : '本机查询'} ${await app.getUrl()}`)
