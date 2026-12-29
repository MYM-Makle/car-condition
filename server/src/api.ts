import 'reflect-metadata'
import { randomUUID } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { BadRequestException, Body, Catch, Controller, ForbiddenException, Get, HttpCode, HttpException, Inject, Module, NotFoundException, Param, Post, Query, Req, Res, UnauthorizedException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import type { NextFunction, Request, Response } from 'express'
import { ApiError, getCondition, getVehicles, login, loginKey, record, sendCode, vehicleSession, type Condition, type Session, type Vehicle } from '../../mobile/src/changan.ts'
import { parsers, readVehicle, type Query as Filters, type Resource } from '../../mobile/src/readings.ts'

type Account = { session: Session; vehicles: Vehicle[]; models: Map<string,Condition> }
const expired = ['2','46000','1005']

@Catch()
class ApiErrors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>()
    if (error instanceof ApiError) {
      const status = expired.includes(error.code) ? 401 : error.code === '403' ? 403 : error.code === '40005' ? 422 : 502
      return res.status(status).json({ code: error.code || 'UPSTREAM', message: error.message })
    }
    const status = error instanceof HttpException ? error.getStatus() : 500
    const message = error instanceof HttpException && status < 500 ? error.message : '服务暂不可用'
    return res.status(status).json({ code: String(status), message })
  }
}

@Controller('api')
class CarApi {
  private readonly accounts = new Map<string, Account>()
  private readonly cooldowns = new Map<string, number>()
  private readonly cookie: string
  private readonly sweep = setInterval(() => {
    for (const [id, account] of this.accounts) if (account.session.expiresAt <= Date.now()) this.accounts.delete(id)
    for (const [key, until] of this.cooldowns) if (until <= Date.now()) this.cooldowns.delete(key)
  }, 60000).unref()

  constructor(@Inject('DEMO') private readonly demo: boolean) {
    this.cookie = demo ? 'eado_preview' : 'eado_session'
  }

  onModuleDestroy() { clearInterval(this.sweep) }

  private id(req: Request) {
    const prefix = this.cookie + '='
    return req.headers.cookie?.split(';').map(s => s.trim()).find(s => s.startsWith(prefix))?.slice(prefix.length) ?? ''
  }

  private save(req: Request, res: Response, session: Session) {
    this.accounts.delete(this.id(req))
    const id = randomUUID()
    this.accounts.set(id, { session, vehicles: [], models:new Map() })
    res.cookie(this.cookie, id, { httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/api', maxAge: session.expiresAt - Date.now() })
    return { demo: this.demo, expiresAt: session.expiresAt }
  }

  private async authorized<T>(req: Request, read: (account: Account) => Promise<T>) {
    const id = this.id(req)
    const account = this.accounts.get(id)
    if (!account || account.session.expiresAt <= Date.now()) {
      this.accounts.delete(id)
      throw new UnauthorizedException('登录已过期，请重新登录')
    }
    try {
      const data = await read(account)
      if (!this.accounts.has(id) || account.session.expiresAt <= Date.now()) throw new UnauthorizedException('登录已失效')
      return data
    } catch (error) {
      if (error instanceof ApiError && expired.includes(error.code)) this.accounts.delete(id)
      throw error
    }
  }

  @Get('auth/session')
  session(@Req() req: Request) {
    const expiresAt = this.accounts.get(this.id(req))?.session.expiresAt ?? 0
    return { demo: this.demo, expiresAt: expiresAt > Date.now() ? expiresAt : 0 }
  }

  @Post('auth/login-key') @HttpCode(200)
  async key(@Body() body:unknown) {
    if (this.demo) throw new ForbiddenException('演示环境请使用体验登录')
    if (!record(body) || typeof body.mobile !== 'string' || !/^1[3-9]\d{9}$/.test(body.mobile) || Object.keys(body).length !== 1) throw new BadRequestException('手机号格式错误')
    this.limit('login-key',2000)
    return loginKey(body.mobile)
  }

  @Post('auth/login') @HttpCode(200)
  async login(@Req() req: Request, @Res({passthrough:true}) res: Response, @Body() body: unknown) {
    if (this.demo) return this.save(req,res,{token:'',deviceId:'',expiresAt:Date.now()+86400000})
    if (!record(body) || typeof body.mobile !== 'string' || !/^1[3-9]\d{9}$/.test(body.mobile)) throw new BadRequestException('手机号格式错误')
    const count = Object.keys(body).length
    const credential = count === 2 && typeof body.vercode === 'string' && /^\d{4,8}$/.test(body.vercode) ? body.vercode :
      count === 3 && typeof body.enKeyId === 'string' && /^[\w-]{1,96}$/.test(body.enKeyId) && typeof body.ciphertext === 'string' &&
      /^[A-Za-z0-9+/]{170,684}={0,2}$/.test(body.ciphertext) && [128,256,384,512].includes(Buffer.from(body.ciphertext,'base64').length)
        ? { enKeyId:body.enKeyId, ciphertext:body.ciphertext } : null
    if (!credential) throw new BadRequestException('登录参数错误')
    this.limit('login', 2000)
    const session = await login(body.mobile,credential,randomUUID().replaceAll('-',''))
    return this.save(req,res,await vehicleSession(session))
  }

  private limit(key: string, ms: number) {
    if ((this.cooldowns.get(key) ?? 0) > Date.now()) throw new HttpException('请稍后重试',429)
    this.cooldowns.set(key,Date.now()+ms)
  }

  @Post('auth/sms') @HttpCode(200)
  async sms(@Body() body: unknown) {
    if (this.demo) throw new ForbiddenException('演示环境不会发送短信')
    if (!record(body) || typeof body.mobile !== 'string' || !/^1[3-9]\d{9}$/.test(body.mobile) || Object.keys(body).length !== 1) throw new BadRequestException('手机号格式错误')
    this.limit('sms',60000)
    await sendCode(body.mobile)
    return { sent:true }
  }

  @Post('auth/logout') @HttpCode(200)
  logout(@Req() req: Request,@Res({passthrough:true}) res: Response) {
    this.accounts.delete(this.id(req))
    res.clearCookie(this.cookie,{httpOnly:true, sameSite:'strict', secure:req.secure, path:'/api'})
    return { signedOut:true }
  }

  @Get('vehicles')
  vehicles(@Req() req: Request) {
    return this.authorized(req,async account => {
      account.vehicles = this.demo ? (await import('../../mobile/src/preview.js')).vehicles : await getVehicles(account.session)
      return account.vehicles
    })
  }

  @Post('vehicles/:carId/simulation') @HttpCode(200)
  simulate(@Req() req:Request, @Param('carId') carId:string, @Body() patch:unknown) {
    if (!this.demo) throw new ForbiddenException('当前服务仅支持查询')
    return this.authorized(req,async account => {
      const car = account.vehicles.find(item => item.id === carId)
      if (!car) throw new ForbiddenException('请先选择车辆')
      const demo = await import('../../mobile/src/preview.js')
      if (!demo.sample(car,'permissions').includes('车模演示')) throw new ForbiddenException('未授权模拟')
      if (!record(patch) || !Object.keys(patch).length) throw new BadRequestException('缺少模拟状态')
      for (const [key,value] of Object.entries(patch)) {
        if (key === 'doorSides' && Array.isArray(value) && value.length === 4 && value.every(v => typeof v === 'boolean')) continue
        if (!['locked','engine','ac','windows','sunroof','trunk','doors','hood'].includes(key) || typeof value !== 'boolean') throw new BadRequestException('无效的模拟状态')
      }
      const previous = account.models.get(carId)
      if (!previous) throw new BadRequestException('请先加载车况')
      const updated = { ...previous, ...patch }
      if (updated.doors && updated.locked) throw new BadRequestException('请先关闭车门')
      if (patch.engine !== undefined) updated.headlights = updated.positionLights = updated.engine
      account.models.set(carId,updated)
      return { simulated:true, condition:updated }
    })
  }

  @Post('vehicles/:carId/violations') @HttpCode(200)
  violations(@Req() req: Request,@Param('carId') carId: string,@Body() body: unknown) {
    return this.authorized(req,async account => {
      const car = account.vehicles.find(item => item.id === carId)
      if (!car) throw new ForbiddenException('请先选择车辆')
      if (this.demo) return []
      if (!record(body) || typeof body.cityId !== 'string' || !/^[\w-]{1,32}$/.test(body.cityId) ||
        typeof body.authorization !== 'string' || !body.authorization.trim() || body.authorization.length > 512 || Object.keys(body).length !== 2) {
        throw new BadRequestException('违章查询需城市和车主专项授权')
      }
      return readVehicle(account.session,car,'violations',{cityId:body.cityId,authorization:body.authorization})
    })
  }

  @Get(['vehicles/:carId/:resource','trips/:carId','trips/:carId/detail','diagnosis/:carId','diagnosis/:carId/details','reports/:carId/:period'])
  lookup(@Req() req: Request,@Param('carId') carId: string,@Param('resource') resource: string,@Param('period') period: string,@Query() query: Filters) {
    const path = req.path.replace(/\/$/,'')
    const group = path.split('/')[2]
    const name = group === 'reports' ? period : group === 'trips' ? (path.endsWith('/detail')?'trip':'trips') :
      group === 'diagnosis' ? (path.endsWith('/details')?'check':'diagnosis') : resource
    if (group === 'reports' && !['day','month','trend'].includes(name)) throw new NotFoundException('未知报告')
    if (name === 'violations' || (name !== 'condition' && !Object.hasOwn(parsers,name))) throw new NotFoundException('未知查询')
    const rules: Record<string,RegExp> = { id:/^[\w.-]{1,100}$/, startTime:/^[\d:T+. Z-]{1,40}$/, endTime:/^[\d:T+. Z-]{1,40}$/, date:/^\d{4}-\d{2}-\d{2}$/, page:/^[1-9]\d{0,3}$/ }
    for (const [key,value] of Object.entries(query)) {
      if (!Object.hasOwn(rules,key) || typeof value !== 'string' || !rules[key].test(value)) throw new BadRequestException('查询参数错误')
    }
    if ((name === 'trip' || name === 'check') && !query.id) throw new BadRequestException('缺少记录编号')
    return this.authorized(req, async account => {
      const car = account.vehicles.find(item => item.id === carId)
      if (!car) throw new ForbiddenException('请重新选择已绑定的车辆')
      if (this.demo) {
        const demo = await import('../../mobile/src/preview.js')
        if (name !== 'condition') return demo.sample(car,name as Resource,query)
        const current = await demo.condition(car,account.models.get(car.id))
        account.models.set(car.id,current)
        return current
      }
      return name === 'condition' ? getCondition(account.session,car) : readVehicle(account.session,car,name as Resource,query)
    })
  }
}

export async function createApp(demo: boolean) {
  @Module({ controllers:[CarApi], providers:[{ provide:'DEMO', useValue:demo }] })
  class AppModule {}
  const app = await NestFactory.create<NestExpressApplication>(AppModule,{logger:false})
  app.use((req:Request,res:Response,next:NextFunction) => {
    res.set({'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'})
    if (!['127.0.0.1','localhost'].includes(req.hostname) || (req.path.startsWith('/api/') && req.get('X-Eado-Client') !== 'mobile')) {
      return res.status(403).json({code:'403',message:'仅允许本机应用访问'})
    }
    next()
  })
  app.useGlobalFilters(new ApiErrors())
  app.useStaticAssets(fileURLToPath(new URL('../../../../mobile/dist-web/',import.meta.url)))
  return app
}
