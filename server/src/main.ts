import { createApp } from './api.js'

const demo = process.argv.includes('--demo')
const app = await createApp(demo)
app.enableShutdownHooks()
await app.listen(demo ? 4175 : 4174,'127.0.0.1')
console.log(`${demo ? '模拟联调' : '本机查询'} ${await app.getUrl()}`)
