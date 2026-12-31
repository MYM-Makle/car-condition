<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Condition } from './changan.ts'

const props = defineProps<{ car: Partial<Condition>; plate?: string; slit?:boolean; inside: boolean; pose: number[]; flash: number; hazards: boolean; lockFlash: number }>()
type Hotspot = { key: 'windows' | 'sunroof' | 'trunk'; left: number; top: number }
const emit = defineEmits<{ failed: []; rotate: []; cabinPoints: [{key:number; left:number; top:number}[]]; hotspots: [Hotspot[]]; wheels: [{index:number; left:number; top:number}[]]; part: ['doors' | 'trunk' | 'sunroof' | 'hood', number?] }>()
const anchors = new Map<string, T.Object3D>()
const projected = new T.Vector3()
const canvas = ref<HTMLCanvasElement>()
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(26, 1, .3, 48)
const orbit = new T.Vector3()
const target = new T.Vector3()
const ray = new T.Raycaster()
const sides = ['FrontL', 'FrontR', 'RearL', 'RearR']
const materials = new Map<string, T.MeshStandardMaterial>()
const parts = new Map<string, T.AnimationAction>()
const intensity = { beam: 0, tail: 0, amber: 0 }
const halos: { lamp: T.Sprite; normal: T.Vector3; type: keyof typeof intensity }[] = []
const interior = new T.Scene()
let climateLight: T.Sprite
const radians = Math.PI / 180
const cabinAnchors = [[-3,-7],[-37,-12],[0,58],[0,22],[0,-25],[180,-6]].map(([yaw,pitch]) =>
  new T.Vector3(-Math.cos(yaw*radians), Math.tan(pitch*radians), -Math.sin(yaw*radians)).multiplyScalar(4))
let renderer: T.WebGLRenderer | undefined
let observer: ResizeObserver | undefined
let lighting: T.WebGLRenderTarget | undefined
let floor: Reflector | undefined
let mixer: T.AnimationMixer | undefined
let frame = 0, last = 0, lightTimer = 0
const headlights = { trigger: 0, next: 0, steps: 0, on: false, repeat: false }
const indicators = { ...headlights }
let dragging = false, moved = false, x = 0, y = 0
const vehicle = new T.Group()
let arrivalStart: number | null = null

function driveIn() {
  if (!mixer || props.inside) return
  aim(true)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  arrivalStart = 0
  emit('hotspots', [])
  emit('wheels', [])
}

function animate() {
  if (frame || !mixer || !canvas.value || !canvas.value.clientWidth) return
  frame = requestAnimationFrame(render)
}

function aim(reset: boolean) {
  const [yaw, pitch, fov = 74] = props.pose
  target.set(yaw, pitch, fov)
  if (reset) orbit.copy(target)
  else target.x += 360 * Math.round((orbit.x - yaw) / 360)
  animate()
}
watch(() => props.pose, (_, previous) => {
  arrivalStart = null
  aim(previous.length !== props.pose.length)
})
watch(() => [props.car, props.slit, props.flash, props.hazards, props.lockFlash], animate)

// 每次渲染至多推进一次亮灭，避免低帧率下跳过整次闪烁。
function blink(light: typeof headlights, trigger: number, pulses: number, interval: number, now: number, repeat = false) {
  if (light.trigger !== trigger || repeat !== light.repeat) {
    light.steps = repeat ? Infinity : light.trigger !== trigger ? pulses * 2 : 0
    light.trigger = trigger
    light.repeat = repeat
    light.next = 0
    light.on = false
  }
  if (light.steps && now >= light.next) {
    light.on = !light.on
    light.next = now + interval
    light.steps--
  }
  return light.on
}

function drawParts(dt: number, now: number) {
  const c = props.car
  const opened: Record<string, boolean> = { Trunk: !!c.trunk, Sunroof: !!c.sunroof, Hood: !!c.hood }
  sides.forEach((side,i) => {
    opened['Door' + side] = !!c.doorSides?.[i]
    opened['Window' + side] = c.windowSides?.[i] ?? !!c.windows
  })
  let moving = false
  for (const [name, action] of parts) {
    const end = !opened[name] ? 0 : props.slit && name.startsWith('Window') ? .08 : 1
    const step = dt / (name.startsWith('Window') ? .45 : .68)
    const progress = action.time + T.MathUtils.clamp(end - action.time, -step, step)
    action.time = progress
    if (progress !== end) moving = true
  }
  mixer?.update(0)
  const bright = blink(headlights, props.flash, 3, 280, now) || arrivalStart !== null
  const yellow = blink(indicators, props.lockFlash, 2, 340, now, props.hazards) ||
    (arrivalStart !== null && (now - arrivalStart) % 560 < 280)
  // 车静止时仅在下一次亮灭时重绘，避免持续双闪占满渲染帧。
  clearTimeout(lightTimer)
  if (!props.inside && (headlights.steps || indicators.steps)) {
    const next = Math.min(headlights.steps ? headlights.next : Infinity, indicators.steps ? indicators.next : Infinity)
    lightTimer = window.setTimeout(animate, next - now)
  }
  const running = c.headlights ?? (import.meta.env.MODE === 'h5' && c.engine)
  const position = c.positionLights ?? running
  materials.get('Headlamp')?.emissive.setScalar(bright ? 5 : position || running ? 1.1 : .085)
  materials.get('Projector')?.emissive.setRGB(.65,.82,1).multiplyScalar(bright ? 5 : running ? 1 : 0)
  materials.get('TailLED')?.emissive.setRGB(bright ? 4 : position || running ? 1.7 : .12, .002, .002)
  materials.get('Repeater')!.visible = yellow
  intensity.beam = bright ? .98 : running ? .22 : 0
  intensity.tail = bright ? .92 : position || running ? .36 : 0
  intensity.amber = yellow ? .87 : 0
  materials.get('Dashboard')?.emissive.setRGB(0, c.engine ? .39 : 0, c.engine ? .85 : 0)
  materials.get('Vents')?.emissive.setRGB(0, c.ac ? .65 : 0, c.ac ? 1 : 0)
  return moving
}

function render(now: number) {
  frame = 0
  if (!renderer || !canvas.value?.clientWidth) return
  const dt = Math.min(.2, (now-last)/1000)
  last = now
  if (arrivalStart !== null || vehicle.position.x !== 0) {
    if (arrivalStart === 0) arrivalStart = now
    const elapsed = arrivalStart === null ? 1800 : now - arrivalStart
    vehicle.position.x = 6.8 * Math.max(0, 1 - elapsed / 1550) ** 2
    for (const side of sides) {
      const wheel = anchors.get('Wheel'+side)
      if (wheel) wheel.rotation.z = -vehicle.position.x / .338
    }
    if (elapsed >= 1800) arrivalStart = null
  }
  const moving = drawParts(dt, now)
  const turning = target.distanceToSquared(orbit) > .001
  if (turning) orbit.lerp(target, 1 - Math.exp(-dt*8))
  else orbit.copy(target)
  const a = orbit.x*radians, b = orbit.y*radians
  if (props.inside) {
    camera.position.set(0,0,0)
    camera.lookAt(-Math.cos(a)*Math.cos(b),Math.sin(b),-Math.sin(a)*Math.cos(b))
    camera.fov = orbit.z
    climateLight.material.opacity = props.car.ac ? .55 : 0
  } else {
    const distance = 10 + (5.8 + 17 * Math.sin(a)**4) * Math.cos(2*a)**4
    const spread = Math.max(...sides.map(side => parts.get('Door'+side)!.time))
    const trunk = parts.get('Trunk')!.time
    const halfWidth = 2.71 - .91*Math.sin(a)**4 + .49*spread + .39*trunk
    const center = .604 + .07*Math.sin(b) + .14*trunk + .08*spread
    camera.position.set(-distance*Math.sin(a)*Math.cos(b), center + distance*Math.sin(b), distance*Math.cos(a)*Math.cos(b))
    camera.lookAt(0,center,0)
    // 灯带由车身深度遮挡，额外的光晕随灯壳朝向衰减，避免从背面漏光。
    for (const { lamp, normal, type } of halos) {
      lamp.visible = intensity[type] > 0
      if (!lamp.visible) continue
      const eye = lamp.parent!.worldToLocal(lamp.position.copy(camera.position)).normalize()
      lamp.material.opacity = intensity[type] * T.MathUtils.smoothstep(eye.dot(normal), .13, .78)
      eye.multiplyScalar(lamp.scale.x * .16)
    }
    camera.fov = 2 * Math.atan(Math.max(halfWidth / camera.aspect, 1.28 + Math.sin(b)*(1.15 + .59*spread) + .26*trunk) / distance) / radians
  }
  camera.updateProjectionMatrix()
  if (!props.inside) {
    camera.projectionMatrix.elements[8] = -.059*Math.sin(2*a)*Math.cos(b)
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  renderer.render(props.inside ? interior : scene, camera)
  if (arrivalStart !== null) {
    animate()
    return
  }
  const { clientWidth, clientHeight } = canvas.value
  if (props.inside) {
    const points = []
    for (const [key,anchor] of cabinAnchors.entries()) {
      projected.copy(anchor).project(camera)
      if (Math.abs(projected.z) > 1) continue
      const left = (1 + projected.x) * clientWidth / 2
      const top = (1 - projected.y) * clientHeight / 2
      if (left < 16 || left > clientWidth-16 || top < 16 || top > clientHeight-40 || (top < 50 && left < 170)) continue
      points.push({ key:key===5 ? 3 : key, left, top })
    }
    emit('cabinPoints', points)
  } else {
    const points: Hotspot[] = []
    const side = camera.position.z >= 0 ? 'L' : 'R'
    for (const [key, name] of [['sunroof','Sunroof'], ['windows','WindowFront'+side], ['trunk','Trunk']] as const) {
      const anchor = anchors.get(name)
      if (!anchor || (key === 'trunk' && Math.sin(a) > .9)) continue
      if (key === 'trunk') anchor.position.z = Math.sign(camera.position.z) * .68 * Math.max(0, Math.sin(a))
      anchor.getWorldPosition(projected).project(camera)
      const left = (1 + projected.x) * clientWidth / 2
      const top = (1 - projected.y) * clientHeight / 2
      if (points.some(point => Math.hypot(point.left-left,point.top-top) < 24)) continue
      points.push({ key, left, top })
    }
    emit('hotspots', points)
    const wheels = []
    for (const [index,name] of sides.entries()) {
      const wheel = anchors.get('Wheel'+name)
      if (!wheel || !name.endsWith(side) || Math.abs(camera.position.z) < 1.1) continue
      wheel.localToWorld(projected.set(0,0,side === 'L' ? .115 : -.115)).project(camera)
      const left = (1 + projected.x) * clientWidth / 2
      const top = (1 - projected.y) * clientHeight / 2
      if (left < 15 || left > clientWidth-15 || top < 15 || top > clientHeight-15) continue
      wheels.push({ index, left, top })
    }
    emit('wheels',wheels)
  }
  if (moving || turning) animate()
}

function pointerDown(e: PointerEvent) {
  if (!e.isPrimary || !canvas.value) return
  if (arrivalStart !== null) {
    arrivalStart = null
    animate()
    return
  }
  if (e.currentTarget === canvas.value) canvas.value.setPointerCapture(e.pointerId)
  dragging = true
  moved = false
  x = e.clientX
  y = e.clientY
}
function drag(e: PointerEvent) {
  if (!dragging || !e.isPrimary || !e.buttons) return
  const dx = e.clientX-x, dy = e.clientY-y
  if (!moved && Math.hypot(dx,dy) < 4) return
  if (!moved) {
    canvas.value?.setPointerCapture(e.pointerId)
    emit('rotate')
  }
  moved = true
  x = e.clientX
  y = e.clientY
  if (props.inside) {
    orbit.x -= dx * 180 / (canvas.value?.clientWidth || 390)
    orbit.y = T.MathUtils.clamp(orbit.y + dy * .36,-82,82)
  } else {
    orbit.x += dx * .52
    orbit.y = T.MathUtils.clamp(orbit.y + dy * .24, 3, 68)
  }
  target.copy(orbit)
  animate()
}
defineExpose({ pointerDown, drag, pointerUp, driveIn })
function pointerUp(e: PointerEvent) {
  if (!dragging || !e.isPrimary) return
  dragging = false
  if (moved || props.inside || !canvas.value) return
  const rect = canvas.value.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1, 1-2*(e.clientY-rect.top)/rect.height),camera)
  const hit = ray.intersectObjects(scene.children,true).find(h => h.object instanceof T.Mesh)
  const node = hit?.object.parent?.name ?? ''
  const door = sides.findIndex(s => node === 'Door'+s || node === 'Window'+s)
  if (door >= 0) emit('part','doors',door)
  else if (node === 'Trunk') emit('part','trunk')
  else if (node === 'Sunroof') emit('part','sunroof')
  else if (node === 'Hood') emit('part','hood')
}

function studio(gl: T.WebGLRenderer) {
  const room = new T.Scene()
  room.background = new T.Color(0x111620)
  const shape = new T.PlaneGeometry()
  for(const [x,y,z,w,h,power] of [[0,5,1,12,5,2.1],[-4,3,4,5,1.3,3.1],[4,2,-5,9,1.1,3.4],[-6,1,-1,4,2,.85],[2,1,7,12,.46,1.15],[3,4,6,6,2,1.48],[6,1,0,1,4,1.75]]) {
    const panel = new T.Mesh(shape, new T.MeshBasicMaterial({color:new T.Color(power*.9,power*.95,power),side:T.DoubleSide}))
    panel.scale.set(w,h,1)
    panel.position.set(x,y,z)
    panel.lookAt(0,0,0)
    room.add(panel)
  }
  const generator = new T.PMREMGenerator(gl)
  lighting = generator.fromScene(room,.018)
  scene.environment = lighting.texture
  generator.dispose()
  shape.dispose()
  room.children.forEach(node => { if(node instanceof T.Mesh) node.material.dispose() })
  const key = new T.DirectionalLight(0xfffaff,.44)
  key.position.set(-4,6,3)
  scene.add(key, new T.HemisphereLight(0xe0e9ff,0x171b25,.24))
  if (gl.extensions.has('EXT_color_buffer_float')) {
    floor = new Reflector(new T.PlaneGeometry(26,26), { textureWidth: 420, textureHeight: 300, multisample: 0 })
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -.009
    const surface = floor.material as T.ShaderMaterial
    surface.transparent = true
    surface.depthWrite = false
    surface.fragmentShader = surface.fragmentShader.replace('blendOverlay( base.rgb, color ), 1.0', 'base.rgb, .105 * base.a')
    floor.renderOrder = -1
    scene.add(floor)
  }
}

function applyPlate(mesh: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>, plate: string) {
  const sheet = document.createElement('canvas')
  sheet.width = 880
  sheet.height = 270
  const ctx = sheet.getContext('2d')!
  const green = plate.length === 8
  const paint = ctx.createLinearGradient(0,0,0,sheet.height)
  paint.addColorStop(0,green ? '#f1fff1' : '#1059da')
  paint.addColorStop(1,green ? '#64d46e' : '#0034a8')
  ctx.fillStyle = paint
  ctx.fillRect(0,0,sheet.width,sheet.height)
  ctx.strokeStyle = ctx.fillStyle = green ? '#101c19' : '#fff'
  ctx.lineWidth = 7
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(12,12,856,246,16)
  else ctx.rect(12,12,856,246)
  ctx.stroke()
  ctx.textAlign = 'center'
  const step = 764 / plate.length
  for (let i=0; i<plate.length; i++) {
    ctx.font = i ? 'bold 226px Arial, sans-serif' : 'bold 182px sans-serif'
    const { actualBoundingBoxAscent, actualBoundingBoxDescent } = ctx.measureText(plate[i])
    const baseline = 135 + (actualBoundingBoxAscent - actualBoundingBoxDescent) / 2
    ctx.fillText(plate[i], 39 + (i+.5)*step + (i<2 ? 0 : 38), baseline, step-16)
  }
  ctx.beginPath()
  ctx.arc(58 + 2*step,135,14,0,Math.PI*2)
  ctx.fill()

  // 前后牌照原本共用图集，按两面各自的朝向铺满同一张车牌。
  const { geometry, material } = mesh
  geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox!
  const { position, uv } = geometry.attributes
  for (let i=0; i<position.count; i++) {
    const u = (position.getZ(i)-min.z)/(max.z-min.z)
    uv.setXY(i,position.getX(i)<0 ? u : 1-u,(max.y-position.getY(i))/(max.y-min.y))
  }
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.flipY = false
  texture.anisotropy = Math.min(8, renderer!.capabilities.getMaxAnisotropy())
  material.map = material.emissiveMap = texture
}

function radialTexture() {
  const sheet = document.createElement('canvas')
  sheet.width = sheet.height = 128
  const ctx = sheet.getContext('2d')!
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64)
  for(const [at,alpha] of [[0,1],[.11,.8],[.32,.34],[.64,.085],[1,0]]) gradient.addColorStop(at,`rgba(255,255,255,${alpha})`)
  ctx.fillStyle = gradient
  ctx.fillRect(0,0,128,128)
  return new T.CanvasTexture(sheet)
}

function release(root: T.Object3D) {
  root.traverse(node => {
    if (node instanceof T.Mesh || node instanceof T.Sprite) {
      node.geometry.dispose()
      node.material.map?.dispose()
      node.material.dispose()
    }
  })
}

onMounted(async () => {
  const el = canvas.value!
  try {
    renderer = new T.WebGLRenderer({ canvas: el, alpha: true, antialias: true, powerPreference: 'low-power' })
    renderer.setPixelRatio(Math.min(2,devicePixelRatio))
    const loader = new GLTFLoader()
    const [model, texture] = await Promise.all([loader.loadAsync('/eado/eado-plus.glb?v=2'), new T.TextureLoader().loadAsync('/eado/interior-pano.jpg')])
    if (!canvas.value) { release(model.scene); texture.dispose(); return }
    texture.colorSpace = T.SRGBColorSpace
    interior.add(new T.Mesh(new T.SphereGeometry(8,72,44).scale(-1,1,1),new T.MeshBasicMaterial({map:texture})))
    studio(renderer)
    scene.add(vehicle)
    vehicle.add(model.scene)
    for (const side of sides) {
      const wheel = model.scene.getObjectByName('Wheel'+side)
      if (wheel) anchors.set('Wheel'+side,wheel)
    }
    for (const name of ['Sunroof','WindowFrontL','WindowFrontR','Trunk']) {
      const part = model.scene.getObjectByName(name)
      if (!part) continue
      const anchor = new T.Object3D()
      new T.Box3().setFromObject(part,true).getCenter(anchor.position)
      const mount = name.startsWith('Window') && part.parent ? part.parent : part
      mount.worldToLocal(anchor.position)
      mount.add(anchor)
      anchors.set(name,anchor)
    }
    mixer = new T.AnimationMixer(model.scene)
    for(const clip of model.animations) {
      const action = mixer.clipAction(clip).setLoop(T.LoopOnce,1).play()
      action.paused = true
      action.clampWhenFinished = true
      parts.set(clip.name, action)
    }
    model.scene.traverse(node => {
      if (!(node instanceof T.Mesh)) return
      materials.set(node.material.name,node.material)
      if (node.material.name === 'Plate' && props.plate) applyPlate(node,props.plate)
    })
    materials.get('Repeater')!.emissive.setRGB(2,.54,.002)
    const glow = radialTexture()
    const colors = { beam: 0xc5e9ff, tail: 0xff1609, amber: 0xffae00 }
    for (const [name, type, size, x, z] of [
      ['Beam','beam',.74,-1,.84], ['TailLight','tail',.54,1,.91], ['LidLight','tail',.34,1,.2],
      ['FrontTurn','amber',.48,-1,1.2], ['RearTurn','amber',.43,1,1.2], ['MirrorTurn','amber',.26,-.37,1],
    ] as const) for (const side of ['L','R']) {
      const lamp = new T.Sprite(new T.SpriteMaterial({map:glow, color:colors[type], blending:T.AdditiveBlending, depthWrite:false}))
      lamp.scale.setScalar(size)
      halos.push({lamp, type, normal:new T.Vector3(x,.23,side === 'L' ? z : -z).normalize()})
      model.scene.getObjectByName(name+side)!.add(lamp)
    }
    climateLight = new T.Sprite(new T.SpriteMaterial({map:glow, color:0x38cffa, blending:T.AdditiveBlending, depthWrite:false}))
    climateLight.position.copy(cabinAnchors[4])
    climateLight.scale.set(4,2,1)
    interior.add(climateLight)
    const shade = new T.MeshBasicMaterial({map:glow,color:0,transparent:true,depthWrite:false})
    for (const pos of [-1.39, 1.31]) for (const side of [-1,1]) {
      const contact = new T.Mesh(new T.PlaneGeometry(1.4, .65), shade)
      contact.position.set(pos,0,.775*side)
      contact.rotation.x = -Math.PI/2
      vehicle.add(contact)
    }
    for (const pos of [-1, 0, 1]) {
      const pad = new T.Mesh(new T.PlaneGeometry(5.5,3.65),shade)
      pad.position.x = pos
      pad.rotation.x = -Math.PI / 2
      vehicle.add(pad)
    }
    observer = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return
      camera.aspect = el.clientWidth / el.clientHeight
      renderer?.setSize(el.clientWidth, el.clientHeight, false)
      animate()
    })
    observer.observe(el)
    aim(true)
    if (!props.inside && props.pose[0] === 50) driveIn()
  } catch {
    emit('failed')
  }
})

onBeforeUnmount(() => {
  observer?.disconnect()
  cancelAnimationFrame(frame)
  clearTimeout(lightTimer)
  mixer?.stopAllAction()
  release(scene)
  release(interior)
  floor?.dispose()
  lighting?.dispose()
  renderer?.dispose()
})
</script>

<template>
  <canvas ref="canvas" :aria-label="inside ? '逸动 PLUS 全景座舱，拖动环视' : '逸动 PLUS 3D 车模，拖动旋转，点击车门开合'"
    @pointerdown="pointerDown" @pointermove="drag" @pointerup="pointerUp" @pointercancel="dragging = false"
    @webglcontextlost.prevent="emit('failed')" />
</template>

<style scoped>
canvas { position: absolute; inset: 0; display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; }
canvas:active { cursor: grabbing; }
</style>
