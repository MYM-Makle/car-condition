import { readFile, writeFile } from 'node:fs/promises'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// 以 Stitch 外观和俯视图为轮廓参考。单位为米，车头在 -X，左侧在 +Z。
const model = new T.Group()
model.name = 'Eado_PLUS_2021'
const { PI, sin, cos, abs, sqrt, max, min } = Math
const mix = (a,b,t) => a + (b-a)*t
const clamp = t => max(0,min(1,t))
const clips = []
const batches = new Map()
const origins = new Map([[model, [0,0,0]]])
function part(name, pivot, parent=model) {
  const node = new T.Group()
  node.name = name
  node.position.fromArray(pivot).sub(new T.Vector3(...origins.get(parent)))
  origins.set(node, pivot)
  parent.add(node)
  return node
}
function hinge(node, axis, angle) {
  const q = new T.Quaternion().setFromAxisAngle(new T.Vector3(...axis), angle)
  clips.push(new T.AnimationClip(node.name, 1, [new T.QuaternionKeyframeTrack(node.name+'.quaternion',[0,1],[0,0,0,1,...q.toArray()])]))
}
function finish(name, color, metalness=0, roughness=.42, opacity=1) {
  return new T.MeshStandardMaterial({name, color, metalness, roughness, opacity,
    transparent:opacity<1, depthWrite:opacity===1, side:T.DoubleSide})
}
const paint = finish('SilverMist',0xa2a8b3,.64,.31)
const chrome = finish('Polished',0xcbd1d8,.72,.25)
const smoked = finish('SmokedChrome',0x515b6b,.84,.24)
const black = finish('PianoBlack',0x11141a,.46,.21)
const seam = finish('Gasket',0x06070a,.05,.64)
const glass = finish('TintedGlass',0x343842,.15,.22,.87)
glass.emissive.setHex(0x1c2028)
const roofGlass = finish('SmokeRoof',0x141821,.19,.33,.93)
const reflector = finish('HeadlightHousing',0xe8e9eb,.27,.22)
const tire = finish('Rubber',0x0c0f14,.07,.68)
const rotor = finish('BrakeDisc',0x575963,.75,.45)
const seat = finish('Oxblood',0x57252b,0,.59)
const lens = finish('Projector',0x444958,.53,.2)
const led = finish('Headlamp',0xe1edff,.25,.21)
const tail = finish('TailLED',0x99131d,.21,.22)
const signal = finish('Repeater',0x16110a,.08,.49)
const dash = finish('Dashboard',0x183545,.05,.3)
const vents = finish('Vents',0x22333a,.55,.28)
const grille = finish('StarGrille',0x14171e,.8,.32)
const intake = finish('BlackMesh',0xb9b9b9,.34,.42)
const seatPad = finish('DriverHeat',0x60282e,.06,.55)
const scent = finish('Aroma',0x65627d,.32,.35)
const floor = finish('Lining',0x1d1b20,0,.84)
const plateFrame = finish('PlateFrame',0x11151a,.52,.26)
const plate = finish('Plate',0xfafafa,.03,.52)
const fascia = finish('Fascia',0xefefef,.11,.37)
const corner = finish('BumperReturn',0xefefef,.11,.37,.999)
corner.vertexColors=true
const flank = finish('Flank',0xe4e5e7,.14,.41)
const quarterPaint = finish('RightQuarter',0xe4e5e7,.14,.41,.999)
quarterPaint.vertexColors=true
const bonnetPaint = finish('Bonnet',0xe7e7e7,.18,.32)
const sheets = new Map([[flank,'2-side-top'],[bonnetPaint,'2-side-top'],[fascia,'1-front-rear'],[corner,'1-front-rear'],[plate,'1-front-rear'],[reflector,'3-details'],[intake,'3-details']])
sheets.set(quarterPaint,'2-side-top')
const body = part('Body',[0,0,0])

// 同一活动件内按材质合批，保留铰链的局部坐标。
function add(parent, material, geom) {
  const [x,y,z] = origins.get(parent)
  geom.translate(-x,-y,-z)
  if (!sheets.has(material)) geom.deleteAttribute('uv')
  if (!geom.index) geom.setIndex(Array.from({length:geom.attributes.position.count},(_,i)=>i))
  if (!batches.has(parent)) batches.set(parent,new Map())
  const group = batches.get(parent)
  if (!group.has(material)) group.set(material,[])
  group.get(material).push(geom)
}
function patch(parent,mat,nu,nv,point) {
  const positions=[], indices=[], uv=[], colors=[]
  for(let j=0;j<=nv;j++) for(let i=0;i<=nu;i++) {
    const [x,y,z,px,py,alpha]=point(i/nu,j/nv)
    positions.push(x,y,z)
    if(px!==undefined) uv.push(px/1376,py/768)
    if(alpha!==undefined) colors.push(1,1,1,alpha)
    if (i && j) {
      const k=j*(nu+1)+i
      indices.push(k-nu-2,k-nu-1,k,k-nu-2,k,k-1)
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  if (uv.length) geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if (colors.length) geom.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  add(parent,mat,geom)
}
function line(parent,mat,r,points,n=points.length*2,sides=5) {
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  add(parent,mat,new T.TubeGeometry(curve,n,r,sides,false))
}
const samples=(count,fn)=>Array.from({length:count+1},(_,i)=>fn(i/count))
function block(parent,mat,center,size,r=0,angle=0) {
  const g=r ? new RoundedBoxGeometry(...size,1,r) : new T.BoxGeometry(...size)
  add(parent,mat,g.rotateZ(angle).translate(...center))
}
function oval(parent,mat,center,radii) {
  add(parent,mat,new T.SphereGeometry(1,20,10).scale(...radii).translate(...center))
}
function profile(points,x) {
  const i=points.findIndex(p=>p[0]>=x)
  if (i<=0) return (i===0 ? points[0] : points.at(-1))[1]
  const [a,b]=points[i-1], [c,d]=points[i]
  const [e,f]=points[max(0,i-2)], [g,h]=points[min(i+1,points.length-1)]
  const t=(x-a)/(c-a)
  return mix(b,d,t*t*(3-2*t))+(c-a)*t*(1-t)*((1-t)*(d-f)/(c-e)-t*(h-b)/(g-a))
}
// 侧视图用像素标记纵向站位和高度。两个轴心相距 2.70 m，前后悬分别按图纸端点换算。
const X=p=>p<417 ? mix(-2.365,-1.39,(p-233)/184) : p>965 ? mix(1.31,2.365,(p-965)/202) : mix(-1.39,1.31,(p-417)/548)
const Y=q=>(350-q)/205
const axles=[X(417),X(965)]
const belt=p=>profile([[285,179],[335,166],[405,156],[455,152],[500,150],[590,143],[742,135],[936,130],[1005,126],[1060,131],[1125,141]],p)
const crown=p=>profile([[285,166],[328,155],[405,145],[465,140],[487,134],[547,101],[610,70],[669,52],[725,45],[780,43],[845,46],[897,53],[951,68],[1013,92],[1075,117],[1125,126]],p)
const eave=p=>profile([[285,179],[315,167],[361,157],[411,150],[460,147],[490,141],[557,102],[628,70],[683,56],[760,50],[830,53],[892,64],[960,87],[1010,111],[1055,124],[1125,141]],p)
const gauge=p=>profile([[285,232/282],[296,.849],[318,.881],[350,.904],[415,.913],[525,.887],[718,.883],[853,.894],[965,.912],[1050,.905],[1105,.874],[1125,230/282]],p)
const swell=(p,c,r)=>Math.exp(-(((p-c)/r)**2))
function side(p,q,s) {
  const d=q-belt(p), edge=min(T.MathUtils.smoothstep(p,285,373),clamp((1125-p)/62))
  const arch=Math.hypot(min(abs(p-417),abs(p-965)),q-282)
  const shoulder=profile([[0,-.081],[5,-.051],[13,-.017],[17,-.005],[21,-.014],[32,-.011],[52,.001],[93,-.008],[131,-.038],[172,-.047]],d)
  const sculpt=.026*swell(q,278-.042*(p-520),7)*clamp(min((p-510)/90,(878-p)/100))
  const offset=shoulder+sculpt+.023*swell(arch,86,8)-.023*clamp((q-292)/16)
  const z=gauge(p)+mix(-.02*clamp((q-281)/24),offset,edge)
  const wrap=clamp((368-p)/83)
  const u=p+wrap*mix(46,24,clamp((q-210)/35))+max(0,372-p-46*wrap)*clamp((201-q)/24)
  const v=max(q,belt(p)+2)+wrap*clamp((225-q)/17)*mix(7,-9,clamp((q-172)/36))
  return [X(p),Y(q),s*z,u,min(v,profile([[285,304],[340,308],[880,307],[1044,300],[1125,288]],p))]
}
// 侧视参考图只有左侧的油箱盖，右侧同位置取相邻无开口的漆面。
patch(body,quarterPaint,20,20,(u,t)=>{
  const p=994+(u-.5)*58, q=166+(t-.5)*58
  const [x,y,z]=side(p,q,-1)
  return [x,y,z-.003,964+u*8,q,clamp((29-Math.hypot(p-994,q-166))/8)]
})
function upper(p,t,s) {
  const [,y,z]=side(p,belt(p),1)
  const rise=max(0,Y(eave(p))-y)
  const inset=rise*(.52-.064*sin(PI*t)+.047*t**10)
  return [X(p),y+rise*t,s*(z-inset*t)]
}
const faceY=q=>576-Y(q)*279
const lip=(back,u)=>profile(back?[[0,276],[.6,281],[.8,286],[1,faceY(141)]]:[[0,365],[.48,363],[.67,355],[.88,346],[1,faceY(belt(285))]],abs(u))
const frontDepth=[[330,262],[350,245],[365,239],[390,235],[409,234],[466,233],[477,240],[497,241],[505,235],[514,251],[524,277]]
const rearDepth=[[270,1157],[282,1158],[304,1154],[346,1153],[389,1157],[402,1166],[422,1167],[459,1162],[475,1166],[497,1158],[515,1131]]
function cap(back,u,row,lift=0) {
  const p=back?1125:285, s=back?1:-1
  const v=abs(u), y=(576-row)/279
  const x=profile(back?rearDepth:frontDepth,row)
  const edge=side(p,350-205*y,1)[2]
  const channel=back ? .021*swell(row,322,10)+.023*swell(row,442,21)*clamp((.55-v)*6) : .022*swell(row,418,55)*clamp((.78-v)*8)
  const crease=back ? .016*swell(row,346,17) : .028*swell(v,.69+(426-row)*.003, .052)*swell(row,426,48)
  const wrap=clamp((row-(back?399:383))/34)*clamp((508-row)/23)*13*v**8
  // 车头外缘的切线与翼子板相接，避免旋转时灯角形成折面。
  const curve=back ? v**4.4 : .54*v*v+.46*v**8
  const width=back ? edge : edge+(edge-(X(p)-X(x))*4.76*.45)*v**7*(1-v)
  return [X(mix(x,p,curve))+s*(lift+(crease-channel)*(1-v**8)),y,width*u,(back?1025:361)-s*u*((back?230:232)+wrap),row]
}
function top(p,u) {
  const a=abs(u), [x,y,w]=upper(p,1,1)
  const front=clamp((465-p)/180), back=clamp((p-1055)/70)
  const hood=clamp(front*5)*clamp((1-front)*4)
  const ridge=.021*hood*swell(a,.57+.19*(1-front),.095)
  const end=cap(!!back,u,lip(!!back,u))
  const f=front**3+back**2
  const h=mix(Y(crown(p)),y,a**(2.7+hood))+ridge*(1-a**8)+.012*(a**5-a**18)*swell(p,775,245)
  const delta=(end[0]-X(back?1125:285))*f
  const base=back?1125:285
  const dh=(end[1]-Y(mix(crown(base),belt(base),a**2.7)))*(front**6+back**2)
  if(p>=1033) return [x+delta,h+dh,u*w,mix(1071,1138-25*a**5,clamp((p-1067)/58)),555+u*102]
  if(p>=590) return [x+delta,h+dh,u*w,767+(p-590)*.275,555+u*96]
  return [x+delta,h+dh,u*w+(end[2]-u*gauge(285))*f,max(247+90*a**3,p+delta*191),555+u*min(132,w*175)]
}
const roofStart=652,roofEnd=749
const lid=part('Trunk',[X(1066),Y(115),0])
hinge(lid,[0,0,1],1.32)
const hatch=part('Sunroof',[X(roofStart),Y(57),0])
hinge(hatch,[0,0,1],.17)
const bonnet=part('Hood',[X(462),Y(143),0])
hinge(bonnet,[0,0,1],-.72)

// 车顶弧面、前后风挡以及开口边框共用同一组横截面。
function panel(node,mat,xa,xb,ua=-1,ub=1,nu=30,nv=12,dy=0) {
  patch(node,mat,nu,nv,(a,b)=>{
    const u=mix(ua,ub,a), p=top(mix(typeof xa==='function'?xa(u):xa,typeof xb==='function'?xb(u):xb,b),u)
    p[1]+=dy
    return p
  })
}
const cowl=u=>439+30*u*u+12*u**24
const windTop=u=>605+13*u*u-17*u**24
const rearGlass=u=>922-8*u*u+16*u**24
const deck=u=>1067-18*u*u-16*u**24
const lidWidth=184/230
const roofCorner=u=>15*(1-sqrt(1-clamp((abs(u)-.576)/.136)**2))
const roofFront=u=>roofStart+roofCorner(u)
const roofRear=u=>roofEnd-roofCorner(u)
panel(bonnet,bonnetPaint,285,cowl,-.885,.885,42,28)
panel(body,glass,cowl,windTop,-.945,.945,32,22)
panel(body,bonnetPaint,windTop,roofStart)
panel(body,bonnetPaint,roofEnd,rearGlass)
panel(body,glass,rearGlass,deck,-.932,.932,32,20)
panel(body,bonnetPaint,deck,1067)
panel(hatch,roofGlass,roofFront,roofRear,-.712,.712,48,12)
panel(body,seam,roofStart,roofEnd,-.712,.712,14,5,-.046)
for(const s of [-1,1]) {
  panel(body,bonnetPaint,285,cowl,.885*s,s,7,28)
  panel(body,bonnetPaint,roofStart,roofEnd,.712*s,s,8,12)
  panel(body,bonnetPaint,roofStart,roofFront,.576*s,.712*s,9,3)
  panel(body,bonnetPaint,roofRear,roofEnd,.576*s,.712*s,9,3)
  panel(body,bonnetPaint,1067,1125,lidWidth*s,s,10,16)
  line(body,seam,.0027,samples(30,v=>top(mix(285,cowl(.885),v),s*.885)))
  line(hatch,black,.009,samples(10,v=>top(mix(roofFront(.712),roofRear(.712),v),s*.712)))
  line(body,seam,.003,samples(15,v=>top(mix(1067,1125,v),s*lidWidth)))
  line(body,smoked,.007,samples(42,v=>top(mix(481,1045,v),s*.996)))
}
for(const edge of [roofFront,roofRear]) line(hatch,black,.009,samples(48,v=>{const u=(v-.5)*1.424;return top(edge(u),u)}))
for(const [begin,end,w] of [[cowl,windTop,.945],[rearGlass,deck,.932]]) {
  for(const s of [-1,1]) panel(body,paint,begin,end,s*w,s,4,22)
  for(const edge of [begin,end]) line(body,black,.012,samples(32,v=>{const u=(2*v-1)*w;return top(edge(u),u)}))
  for(const s of [-1,1]) line(body,black,.009,samples(22,v=>top(mix(begin(w),end(w),v),s*w)))
}
for(const s of [-1,1]) line(body,black,.006,samples(11,t=>{const u=s*(.82-.78*t);return top(cowl(u)+6+t*6,u)}))
patch(body,smoked,22,16,(u,t)=>{
  const p=872+36*u, r=sin(PI*u)**.45, h=sin(PI*t)
  return [X(p+6*u*r*h),Y(crown(p))-.005+r*(.024+.104*u**4)*h**.6,.033*r*cos(PI*t)*(1-.55*h)]
})
panel(lid,bonnetPaint,1067,1125,-lidWidth,lidWidth,36,16)
panel(lid,floor,1068,1125,-.788,.788,24,9,-.024)
block(body,floor,[1.508,1.036,0],[.581,.042,1.422],.019,-.05)
block(body,floor,[2.013,.458,0],[.481,.313,1.206],.036)
block(body,seam,[1.844,.839,0],[.04,.52,1.233],.019)
for(const s of [-1,1]) {
  block(body,floor,[2.017,.811,s*.604],[.348,.402,.044],.017)
  line(lid,smoked,.016,[[1.867,1.074,s*.515],[1.954,1.036,s*.55],[2.052,.936,s*.55]])
  line(body,black,.012,[[1.865,1.072,s*.58],[2.107,1.022,s*.599],[2.207,.984,s*.605],[2.251,.657,s*.548],[2.292,.617,s*.439]])
}
block(body,seam,[-1.605,.535,0],[1.094,.371,1.336],.081)
block(body,black,[-1.531,.746,0],[.643,.143,.772],.053)
for (let i=-2;i<=2;i++) block(body,smoked,[-1.514,.818,i*.089],[.34,.014,.024])

const aPost=t=>profile([[0,518],[.24,511],[.57,511],[1,520]],t)
const bPost=t=>profile([[0,742],[.27,736],[.66,734],[1,737]],t)
const latch=t=>profile([[0,937],[.101,947],[.21,943],[.4,923],[.67,889],[.89,861],[.96,850],[1,829]],t)
function doorEdge(cut,t) {
  const p=cut(t)
  return [p,mix(belt(p),294,t)]
}
for(const s of [-1,1]) {
  const suffix=s>0?'L':'R'
  const fronts=part('DoorFront'+suffix,[X(517),Y(154),.811*s])
  const backs=part('DoorRear'+suffix,[X(743),Y(136),.81*s])
  hinge(fronts,[0,1,0],-s*1.035)
  hinge(backs,[0,1,0],-s*.89)
  const point=(p,q)=>side(p,q,s)
  const wall=(left,right,t,u)=>{
    const [l,y1]=left(t),[r,y2]=right(t),p=mix(l,r,u)
    return point(p,mix(y1,y2,u)+(belt(p)-mix(belt(l),belt(r),u))*(1-t))
  }
  for(const [a,b,q1,q2] of [[285,338,306,310],[1044,1125,302,292]]) {
    patch(body,flank,20,36,(u,t)=>{const p=mix(a,b,u);return point(p,mix(belt(p),mix(q1,q2,u),t))})
    // 两张正交图在保险杠侧面渐变交接，保留前脸的进气口边缘。
    const rear=a===1044, join=rear?b:a
    patch(body,corner,10,36,(u,t)=>{
      const p=join+(rear?-28:26)*u
      const q=mix(rear?180:202,mix(q1,q2,(p-a)/(b-a)),t)
      const [x,y,z]=point(p,q),[,,,px,py]=cap(rear,s,faceY(q))
      return [x,y,z+.002*s,px+s*(rear?-1:1)*7*u,py,(1-u)**1.5]
    })
  }
  for (const center of [417,965]) {
    const arch=(t,r=79)=>[center-r*cos(t*PI),282-r*sin(t*PI)]
    const start=center===417?0:.5
    patch(body,flank,center===417?56:28,28,(u,t)=>{
      const [p,q]=arch(mix(start,1,u));return point(p,mix(belt(p),q,t))
    })
    patch(body,seam,56,2,(v,t)=>{const p=point(...arch(v));p[2]=mix(p[2],s*.53,t);return p})
    patch(body,flank,56,4,(v,t)=>{
      const p=point(...arch(v,79+t*4));p[2]+=.0045*s*(1-t);return p
    })
    for(const dir of [-1,1]) patch(body,seam,2,4,(v,t)=>{
      const p=point(center+dir*79,mix(282,center===965&&dir===1?302:310,t));p[2]-=s*.299*v;return p
    })
    patch(body,seam,42,2,(u,t)=>{const [p,q]=arch(u);return [X(p),mix(Y(q),.218,t),.53*s]})
  }
  patch(body,flank,7,42,(u,t)=>wall(v=>doorEdge(()=>496,v),v=>doorEdge(aPost,v),t,u))
  // 后门切口顺着轮拱前缘上扬，独立分片可避免开门时把轮拱一起带走。
  const rearWing=t=>{
    if(t<.4) return [965,mix(belt(965),203,t/.4)]
    if(t<.93){const a=(t-.4)/.53*PI/2;return [965-79*sin(a),282-79*cos(a)]}
    return [886,mix(282,294,(t-.93)/.07)]
  }
  patch(body,flank,18,64,(u,t)=>wall(v=>doorEdge(latch,v),rearWing,t,u))
  patch(body,flank,60,6,(u,t)=>point(mix(496,886,u),294+15*t))
  line(body,smoked,.004,samples(26,u=>point(mix(496,886,u),295)))
  block(body,black,[-.05,.207,s*.786],[1.928,.041,.119],.013)
  block(body,black,[X(738),.687,s*.722],[.061,.943,.074],.024)
  line(body,black,.031,[[X(738),.93,s*.73],[X(746),1.175,s*.688],[X(754),1.395,s*.591]])
  for(const [l,r] of [[285,501],[1008,1125]]) {
    patch(body,paint,44,8,(u,t)=>upper(mix(l,r,u),t,s))
  }
  patch(body,paint,76,4,(u,t)=>upper(mix(501,1008,u),.923+.077*t,s))
  for(const front of [true,false]) {
    const node=front?fronts:backs
    const left=front?aPost:bPost, right=front?bPost:latch
    const a=left(0), b=right(0)
    patch(node,flank,37,42,(u,t)=>wall(v=>doorEdge(left,v),v=>doorEdge(right,v),t,u))
    for(const cut of [left,right]) {
      const edge=t=>point(...doorEdge(cut,t))
      if(front||cut===right) line(node,seam,.0027,samples(42,edge))
      patch(node,black,2,42,(u,t)=>{const p=edge(t);p[2]-=s*u*.094;return p})
    }
    const handle=front?700:905, q=front?168:164
    patch(node,flank,22,9,(u,t)=>{
      const p=point(handle+52*(u-.5),q+12*(t-.5));p[2]+=s*.024*sin(PI*u)**.45*sin(PI*t)**.5;return p
    })
    line(node,smoked,.003,samples(8,t=>{const p=point(handle+38*(t-.5),q);p[2]+=.025*s;return p}))
    const pane=part('Window'+(front?'Front':'Rear')+suffix,[X(a),Y(belt(a)),s*.81],node)
    const from=pane.position.clone(),to=from.clone().add(new T.Vector3(0,-.29,-s*.054))
    clips.push(new T.AnimationClip(pane.name,1,[new T.VectorKeyframeTrack(pane.name+'.position',[0,1],[...from.toArray(),...to.toArray()])]))
    const windowPoint=(u,t)=>upper(mix(a+(front?15:13)*t,b+(front?13:-40)*t,u),t*.923,s)
    const panePoint=(u,t)=>windowPoint(mix(.054,.942,u),mix(.043,.913,t))
    patch(pane,glass,27,10,panePoint)
    for(const [start,end] of [[0,.043],[.913,1]]) patch(node,black,28,3,(u,t)=>windowPoint(u,mix(start,end,t)))
    for(const [start,end] of [[0,.054],[.942,1]]) patch(node,black,4,14,(u,t)=>windowPoint(mix(start,end,u),t))
    patch(node,black,24,2,(u,t)=>{const p=windowPoint(u,0);p[2]-=s*t*.122;p[1]-=.058*t;return p})
    patch(node,floor,25,11,(u,t)=>{const p=wall(v=>doorEdge(left,v),v=>doorEdge(right,v),t,u);p[2]-=s*.072;return p})
    for(const t of [0,1]) {
      line(node,t?smoked:chrome,t?.006:.008,samples(26,u=>windowPoint(u,t)))
      line(node,seam,.004,samples(26,u=>panePoint(u,t)))
    }
    const x1=X(a),x2=X(front?b:865)
    block(node,floor,[(x1+x2)/2,.591,s*.744],[x2-x1-.044,.61,.084],.041)
    block(node,seat,[(x1+x2)/2,.68,s*.708],[(x2-x1)*.81,.178,.041],.025)
    block(node,black,[(x1+x2)/2,.601,s*.681],[(x2-x1)*.814,.055,.065],.022)
    line(node,chrome,.009,[[x1+.106,.81,s*.69],[x1+.201,.779,s*.687],[x2-.111,.793,s*.691]])
  }
  const quarter=(u,t)=>upper(mix(937-40*t,1008,u),.923*(t+(1-t)*u**4*.74),s)
  patch(body,black,23,10,quarter)
  patch(body,paint,23,4,(u,t)=>upper(mix(937,1008,u),.923*.74*t*u**4,s))
  patch(body,glass,18,8,(u,t)=>{const p=quarter(.062+u*.839,.116+t*.717);p[2]+=.005*s;return p})
  line(body,chrome,.007,samples(16,u=>quarter(u,0)))
  line(body,smoked,.006,samples(20,u=>quarter(u,1)))
  patch(body,black,5,5,(u,t)=>upper(mix(501,518+15*t,u),.923*t,s))
  line(fronts,black,.027,[[-.855,.999,s*.786],[-.804,1.022,s*.867],[-.775,1.038,s*.935]])
  const mirror=(u,a,r=1)=>{
    const b=sin(PI*u)**.34, h=.067*b*(1.19-.44*u)
    return [-.716+.051*u-r*.194*b*sin(a),1.077-.017*u+r*h*cos(a),s*(.823+.213*u)]
  }
  patch(fronts,paint,26,10,(u,t)=>mirror(u,t*1.64))
  patch(fronts,black,26,8,(u,t)=>mirror(u,mix(1.64,PI,t)))
  patch(fronts,smoked,26,5,(u,t)=>mirror(u,0,2*t-1))
  for(const a of [0,PI]) line(fronts,black,.008,samples(26,u=>mirror(u,a)))
  line(fronts,chrome,.006,samples(20,u=>mirror(.51+.46*u,1.61,1.015)))
  line(fronts,signal,.009,samples(20,u=>mirror(.48+.51*u,1.61,1.036)))
  part('MirrorTurn'+suffix,mirror(.91,1.61,1.036),fronts)
}
block(body,seam,[-.084,.257,0],[3.51,.081,1.31],.028)
block(body,black,[.02,.269,0],[1.943,.082,1.533],.021)
block(body,black,[1.319,.598,0],[.674,.704,1.372],.083)

// 车头、尾箱盖及后保险杠沿相同曲面收边，灯带嵌在灯壳内。
const front=(z,y,d)=>cap(false,z/232,y,d)
const back=(z,y,d)=>cap(true,z/230,y,d)
const lidCut=t=>profile([[0,230*lidWidth],[.23,176],[.54,168],[.83,159],[.93,151],[.975,143],[1,130]],t)
const splitY=(z,t)=>mix(lip(true,z/230),399,t)
patch(body,fascia,78,45,(u,t)=>{
  const v=2*u-1
  return cap(false,v,mix(lip(false,v),faceY(306)-2*(1-abs(v)),t))
})
patch(body,fascia,78,36,(u,t)=>cap(true,2*u-1,mix(399,faceY(292)+6*sin(PI*u),t)))
patch(lid,fascia,54,30,(u,t)=>{
  const z=(2*u-1)*lidCut(t);return back(z,splitY(z,t))
})
line(lid,seam,.0035,samples(40,u=>back((2*u-1)*lidCut(1),399,.002)))
line(body,black,.006,samples(48,u=>cap(false,2*u-1,lip(false,2*u-1),.003)))
for(const s of [-1,1]) {
  const suffix=s>0?'L':'R'
  patch(body,fascia,19,30,(u,t)=>{
    const z=s*mix(lidCut(t),230,u);return back(z,splitY(z,t))
  })
  line(lid,seam,.003,samples(30,t=>back(s*lidCut(t),splitY(lidCut(t),t),.002)))
  patch(lid,floor,3,28,(u,t)=>back(s*lidCut(t),splitY(lidCut(t),t),-.024*u))
  line(body,smoked,.0045,[[116,364],[188,383],[161,397],[140,424],[114,463],[107,466],[0,467]].map(([z,y])=>front(z*s,y,.005)))
  const head=(u,t,d=.006)=>{
    if(u<=.7) {
      const z=mix(115,232,u/.7)
      const bottom=profile([[115,366],[147,373],[173,374],[199,384],[218,382],[232,377]],z)
      const p=front(s*z,mix(lip(false,z/232)+.8,bottom,t),d)
      p[2]+=s*d*(u/.7)**4
      return p
    }
    const r=(u-.7)/.3, v=r*(.53+.47*r)
    const p=side(285+81*v,mix(belt(285)+.6-8*v+2*v*v,203.8-14*v-16*v*v,t),s)
    p[0]-=d*(1-v)**3;p[2]+=s*d;return p
  }
  patch(body,reflector,50,8,(u,t)=>{
    const px=profile([[0,494],[.28,624],[.55,768],[.72,823],[1,878]],u)
    const high=profile([[494,407],[626,365],[760,317],[829,298],[878,293]],px)
    const low=profile([[494,422],[542,441],[626,433],[700,454],[790,436],[820,409],[878,302]],px)
    const p=head(u,t)
    return [p[0],p[1],p[2],px,mix(high,low,t)]
  })
  for(const t of [0,1]) line(body,black,.0045,samples(40,u=>head(u,t,.009)))
  line(body,led,.006,samples(44,u=>head(.053+.906*u,.199,.013)))
  line(body,led,.005,samples(30,u=>head(.32+.41*u,profile([[0,.74],[.42,.88],[.78,.81],[1,.29]],u),.014)))
  line(body,signal,.01,samples(38,u=>head(.125+.813*u,.199,.021)))
  part('FrontTurn'+suffix,head(.675,.199,.021),body)
  part('Beam'+suffix,front(207*s,362,.02),body)
  for (const u of [.209,.304,.393]) line(body,chrome,.003,[head(u,.702,.013),head(u+.046,.31,.013)])
  patch(body,lens,20,4,(u,t)=>front(s*(207+7*t*cos(u*PI*2)),362+7*t*sin(u*PI*2),.016+.004*(1-t)))
  line(body,chrome,.0024,samples(20,t=>front(s*(207+8*cos(t*PI*2)),362+8*sin(t*PI*2),.018)))
  line(body,smoked,.002,[front(s*201,361,.021),front(s*213,361,.021)])
  line(body,black,.005,[[219,409],[207,411],[192,451],[211,473],[221,474]].map(([z,y])=>front(z*s,y,.005)))
  for(let i=0;i<7;i++) line(body,grille,.003,samples(5,t=>front(s*mix(209-i*2.3,222,t),418+i*7,.006)))
  line(body,smoked,.0045,samples(25,u=>front(229*s*u,505-3*u,.004)))
  line(lid,tail,.008,samples(16,u=>back((115+53*u)*s,324-10*u,.01)))
  part('LidLight'+suffix,back(s*145,318,.01),lid)
  const rearLamp=(u,t,d=.006)=>{
    if(u<=.5){
      const z=167+126*u,p=back(s*z,mix(306-8*sin(PI*u),339+8*(u*2)**3,t),d)
      p[2]+=s*d*(2*u)**4;return p
    }
    const v=2*u-1
    const p=side(1125-62*v,mix(145.75-3*sin(PI*v),181.7-35*v,t),s)
    p[0]+=d*(1-v)**3;p[2]+=s*d;return p
  }
  patch(body,fascia,32,8,(u,t)=>{
    const p=rearLamp(u,t), z=profile([[0,167],[.46,213],[.58,222],[1,188]],u)
    return [p[0],p[1],p[2],1025-s*z,mix(309-7*sin(PI*u),338+3*sin(PI*u),t)]
  })
  line(body,tail,.009,samples(32,u=>rearLamp(u*.971,.223,.013)))
  line(body,tail,.007,samples(20,u=>rearLamp(.21+.245*u,profile([[0,.85],[.59,.83],[.85,.71],[1,.26]],u),.015)))
  line(body,signal,.011,samples(30,u=>rearLamp(.052+.81*u,.55,.021)))
  part('RearTurn'+suffix,rearLamp(.46,.55,.021),body)
  part('TailLight'+suffix,rearLamp(.415,.223,.013),body)
  for(const t of [0,1]) line(body,black,.0035,samples(26,u=>rearLamp(u,t,.009)))
  line(body,chrome,.004,[[121,484],[166,485],[184,489],[191,501],[140,500],[121,484]].map(([z,y])=>back(z*s,y,.006)))
}
// 特写图的透视使 V 标两侧宽度不同，沿进气格栅的外缘分别校准。
const meshWidth=y=>profile([[368,113],[375,135],[384,178],[399,156],[421,139],[455,117],[464,108]],y)
function meshPoint(z,y,d) {
  const p=front(z,y,d), row=profile([[368,320],[384,341],[394,360],[464,454]],y)
  const width=profile(z<0?[[320,145],[341,245],[360,210],[400,173],[454,131]]:[[320,112],[341,168],[360,159],[400,142],[454,111]],row)
  const center=clamp((71-abs(z))/54)*clamp((29-abs(y-394))/11)
  p[3]=1162+z*mix(width/meshWidth(y),1.83,center)
  p[4]=mix(row,360+1.84*(y-394),center)
  return p
}
patch(body,intake,46,38,(u,t)=>{const y=368+96*t;return meshPoint((2*u-1)*meshWidth(y),y,.003)})
for(let j=0;j<10;j++) {
  const y=373+j*9.6, span=meshWidth(y)
  for(let i=-8;i<=8;i++) {
    const z=22*(i+.5*(j%2))
    if(abs(z)>span-14 || (abs(z)<28 && y<418) || (abs(z)<73 && y>423) || (abs(z-102)<23 && y<406)) continue
    patch(body,intake,4,2,(u,t)=>meshPoint(z+(u-.5)*21,y+sin(PI*u)*2+t*2,.004+.003*sin(PI*t)))
  }
}
for(const y of [480,488,496]) line(body,grille,.004,samples(36,t=>front((2*t-1)*211,y,.004)))
block(body,black,[-2.339,.319,0],[.025,.087,.134],.008)
for(const rear of [false,true]) {
  const pos=rear?back:front, r=rear?13:17, y=rear?296:394
  patch(rear?lid:body,rear?fascia:reflector,32,4,(u,t)=>{
    const z=r*cos(2*PI*u)*t,h=r*sin(2*PI*u)*t
    const p=pos(z,h+y,.006+.009*(1-t*t))
    if(!rear){p[3]=1162+z*1.49;p[4]=360+h*1.49}
    return p
  })
  line(rear?lid:body,chrome,.0028,samples(32,t=>pos(r*cos(2*PI*t),r*sin(2*PI*t)+y,.008)))
  const sign=rear?1:-1, x=rear?2.347:-2.355
  const k=rear?1025:361.5
  block(body,plateFrame,[x,.468,0],[.04,.142,.452],.009)
  patch(body,plate,4,2,(u,t)=>[x+sign*.022,.468+(.5-t)*.134,sign*(.5-u)*.437,k+122*(u-.5),428+35*t])
}

// 轮胎使用径向剖面，双分叉轮辐、制动盘和轮毂在车轮局部空间共轴。
for(const x of axles) for(const s of [-1,1]) {
  const name='Wheel'+(x<0?'Front':'Rear')+(s>0?'L':'R')
  const wheel=part(name,[x,.338,s*.774])
  const polar=(r,a,z)=>[x+r*cos(a),.338+r*sin(a),s*(.774+z)]
  function lathe(mat,profile,n=64) {
    patch(wheel,mat,n,profile.length-1,(u,v)=>{
      const [r,z]=profile[Math.round(v*(profile.length-1))]
      return polar(r,u*PI*2,z)
    })
  }
  lathe(tire,[[.232,-.095],[.281,-.108],[.32,-.099],[.335,-.082],[.338,-.068],[.338,.066],[.335,.085],[.316,.103],[.284,.11],[.251,.106],[.232,.095],[.232,-.095]])
  for(const z of [-.049,-.016,.016,.049]) lathe(seam,[[.3385,z-.003],[.3385,z+.003]])
  lathe(black,[[.241,-.09],[.246,.099],[.228,.102],[.224,-.08],[0,-.08]])
  lathe(chrome,[[.244,.103],[.246,.111],[.241,.115],[.229,.112]])
  lathe(tire,[[.266,.108],[.268,.113],[.273,.112],[.275,.108]])
  lathe(rotor,[[.041,.064],[.096,.062],[.105,.048],[.172,.048],[.176,.052],[.18,.043],[.18,.032]],48)
  for(const r of [.109,.151,.169])lathe(smoked,[[r,.049],[r+.002,.049]],48)
  for(let k=0;k<52;k++) for (const dir of [-1,1]) {
    patch(wheel,seam,3,1,(u,t)=>polar(.3384-.012*u**4,(k+.44*u+.19*t)*PI/26,dir*(.024+.071*u)))
  }
  block(wheel,grille,[x+.132,.338,s*.828],[.082,.164,.044],.019)
  lathe(black,[[0,.115],[.054,.117],[.072,.094],[.064,.051]],32)
  lathe(chrome,[[.033,.116],[.035,.119],[.038,.116]],28)
  for(let i=0;i<5;i++) {
    const a=PI*.5+i*PI*.4
    oval(wheel,chrome,polar(.05,a,.119),[.008,.008,.006])
    for(const dir of [-1,1]) {
      const spoke=(u,v,extra=0)=>{
        const r=.046+.191*u
        const w=.031+.009*u+.043*u**7
        return polar(r,a+dir*(.276+.059*u)+(v-.5)*w/r,.1+.012*sin(PI*u)+.012*u+extra)
      }
      patch(wheel,black,8,3,spoke)
      patch(wheel,chrome,12,5,(u,v)=>spoke(u,.081+.838*v,.001+.002*sin(v*PI)**.5))
      for(const edge of [0,1])patch(wheel,grille,6,1,(u,v)=>spoke(u,edge,-.029*v))
    }
  }
  patch(wheel,reflector,28,4,(u,t)=>{
    const a=u*PI*2
    return [...polar(.032*t,a,.124-.004*t*t),1162+26*s*t*cos(a),360-26*t*sin(a)]
  })
}

// 车门打开时保留独立门内衬、座椅、仪表台和行李厢内壁。
for (const s of [-1,1]) for(const x of [-.266,.741]) {
  const driver=s>0 && x<0
  const fabric=driver ? seatPad : seat
  block(body,floor,[x,.377,s*.388],[.491,.185,.51],.075)
  block(body,fabric,[x,.493,s*.388],[.48,.112,.476],.055,.085)
  block(body,fabric,[x+.184,.771,s*.388],[.149,.604,.48],.073,-.195)
  block(body,seat,[x+.239,1.114,s*.388],[.142,.185,.264],.055,-.08)
  block(body,floor,[x+.102,.783,s*.388],[.012,.53,.048],.005,-.195)
  block(body,floor,[x-.067,.55,s*.388],[.329,.009,.047],.004,.085)
  for(const edge of [-1,1]) {
    block(body,floor,[x+.108,.765,s*.388+edge*.197],[.123,.529,.078],.037,-.195)
    line(body,smoked,.008,[[x+.243,1.013,s*.388+edge*.076],[x+.239,1.087,s*.388+edge*.076]])
  }
}
block(body,floor,[-.86,.822,0],[.403,.228,1.49],.079)
block(body,black,[-.683,.963,.186],[.04,.183,.745],.019,-.133)
block(body,dash,[-.657,.971,.186],[.009,.139,.692],.004,-.133)
block(body,vents,[-.657,.807,0],[.016,.038,1.336],.007)
block(body,black,[-.28,.522,0],[.835,.201,.249],.05)
block(body,scent,[-.523,.67,0],[.068,.11,.065],.025)
add(body,tire,new T.TorusGeometry(.172,.018,9,42).rotateY(PI/2).rotateZ(-.32).translate(-.544,.85,.398))
block(body,black,[-.541,.84,.398],[.098,.092,.286],.036)
block(body,black,[-.389,1.269,0],[.042,.074,.246],.019)
line(body,black,.01,[[-.389,1.286,0],[-.413,1.343,0]])
block(body,black,[.963,1.046,0],[.094,.077,.048],.023)
for (const [node,materials] of batches) for(const [mat,meshes] of materials) {
  const geom=mergeVertices(mergeGeometries(meshes),.00001)
  const normals=geom.attributes.normal
  for(let i=0;i<normals.count;i++) {
    if (!normals.getX(i) && !normals.getY(i) && !normals.getZ(i)) normals.setXYZ(i,0,1,0)
  }
  for(const attr of Object.values(geom.attributes)) {
    if(attr.count!==normals.count || !attr.array.every(Number.isFinite)) throw Error(node.name+' '+mat.name)
  }
  const mesh=new T.Mesh(geom,mat)
  mesh.name=node.name+'_'+mat.name
  node.add(mesh)
}
globalThis.FileReader=class {
  async readAsArrayBuffer(blob) { this.result=await blob.arrayBuffer(); this.onloadend() }
}
// 直嵌原图可在 Node 中导出自包含 GLB，避免客户端额外下载或重新编码图纸。
const exporter=new GLTFExporter()
exporter.register(writer=>({
  async writeMaterialAsync(mat,def) {
    const name=sheets.get(mat)
    if(!name) return
    const images=writer.json.images??=[]
    const textures=writer.json.textures??=[]
    let index=images.findIndex(image=>image.name===name)
    if(index<0) {
      const data=await readFile(new URL(`eado/${name}.png`,import.meta.url))
      const bufferView=await writer.processBufferViewImage(new Blob([data]))
      index=images.length
      images.push({name,bufferView,mimeType:'image/png'})
      textures.push({source:index})
    }
    def.pbrMetallicRoughness.baseColorTexture={index}
    def.emissiveTexture={index}
    def.emissiveFactor=Array(3).fill(mat===plate ? .68 : .49)
  }
}))
const bytes=await exporter.parseAsync(model,{binary:true,animations:clips,trs:true})
await writeFile(new URL('../public/eado/eado-plus.glb',import.meta.url),new Uint8Array(bytes))
console.log('Eado PLUS',bytes.byteLength,'bytes',clips.map(c=>c.name))
