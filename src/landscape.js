import * as T from 'three'
import {Paint,PI,TAU,v,tint,col,mix,clamp,pick,seed,node,glow,shadows} from './paint.js'
import {towns} from './railway.js'
const meadow=['#99ae53','#92a851','#98a859','#91a650','#9db45d','#9aa956']
const leafColors=['#2f7457','#437c48','#306753','#247461','#588347','#4a834d']
const earth=['#ac6741','#bb7352','#c18959','#8e5940']
const gold=['#f9ae3b','#fec552','#f7df7e']
const red=['#dc5139','#e46036','#cb4530']
const palettes=[
  ['#23889e','#86c3c6','#ffde98','#fff4c8'],
  ['#53b5c8','#baddd2','#fce2aa','#fff6ce'],
  ['#80a7ba','#adcfc2','#ffe2a3','#fff5c4'],
  ['#605793','#de8985','#ffab63','#ffef8d'],
  ['#192949','#425780','#d18880','#fff5c9']
]
function sky(scene,idx){
  const cn=document.createElement('canvas');cn.width=1536;cn.height=896
  const ctx=cn.getContext('2d'),[top,middle,below,sun]=palettes[idx]
  const g=ctx.createLinearGradient(0,0,0,590)
  g.addColorStop(0,top);g.addColorStop(.33,middle);g.addColorStop(.74,below);g.addColorStop(1,below)
  ctx.fillStyle=g;ctx.fillRect(0,0,cn.width,cn.height)
  const r=seed(505)
  if(idx===4){
    ctx.fillStyle='#faf3df'
    for(let i=0;i<260;i++){
      ctx.globalAlpha=.25+r()*.75
      ctx.beginPath();ctx.arc(r()*1536,r()*510,r()*2+.7,0,TAU);ctx.fill()
    }
  }
  ctx.globalAlpha=1
  const x=1147,y=151,radius=idx===4?49:102
  const light=ctx.createRadialGradient(x,y,radius,x,y,421)
  light.addColorStop(0,sun+'94');light.addColorStop(.32,sun+'52');light.addColorStop(1,sun+'00')
  ctx.fillStyle=light;ctx.fillRect(0,0,1536,896)
  ctx.fillStyle=sun;ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fill()
  ctx.lineWidth=1.4;ctx.strokeStyle=sun;ctx.globalAlpha=.55
  ctx.beginPath();ctx.arc(x,y,radius+10,0,TAU);ctx.stroke()
  // Long banks of clouds above the ridge.
  ctx.fillStyle=idx===4?'#9498bb':'#fff6df'
  for(let i=0;i<26;i++){
    const u=r()*1570,w=35+r()*107,v=96+r()*222
    ctx.globalAlpha=.24+r()*.44
    ctx.beginPath()
    ctx.moveTo(u-w,v)
    for(let j=0;j<3;j++){
      const X=u-w+(2*w/3)*j,h=(.03+r()*.18)*w
      ctx.bezierCurveTo(X+w*.32,v-h*.07,X+.2*w,v-h*1.6,X+.667*w,v-1)
    }
    ctx.lineTo(u+w*1.43,v+3)
    ctx.quadraticCurveTo(u-35,v+8,u-w,v)
    ctx.fill()
  }
  const map=new T.CanvasTexture(cn)
  map.colorSpace=T.SRGBColorSpace
  if(scene.background?.isTexture)scene.background.dispose()
  scene.background=map
}
function peak(g,r,x,z,h,rad,base,ice=true){
  const n=16,phase=r()*3
  const rr=Array.from({length:n},()=>.58+r()*.77)
  const o=(r()-.5)*rad*.9
  const get=(i,y,extra=0)=>{
    const a=phase+i/n*TAU
    const size=rad*(1.08-.979*y)*rr[i%n]
    return v(x+Math.cos(a)*size+y*o,-.98+h*y+extra,z+Math.sin(a)*size*.7)
  }
  const ridge=Array.from({length:n},()=>ice?.49+r()*.33:.765+r()*.16)
  const top=v(x+o,h-1,z)
  for(let i=0;i<n;i++){
    const j=(i+1)%n
    const a=get(i,0),b=get(j,0),d=get(i,ridge[i]),e=get(j,ridge[j])
    const f=get(i,.39),l=get(j,.39)
    const c=tint(base,.71+r()*.33)
    g.quad(c,a,b,v(b.x,-4.1,b.z),v(a.x,-4.1,a.z))
    g.tri(c,a,f,b);g.tri(tint(c,1.06),b,f,l)
    g.tri(tint(c,1.08),l,f,d);g.tri(tint(c,.93),d,e,l)
    g.tri(ice?pick(r,['#eee5d4','#fff8e6','#f5f1e5','#c1d4da']):c,d,top,e)
  }
}
function hill(g,r,x,z,y,rad,width,bottom,height,c,depth=1,low=-.8){
  const n=20,a=r()*5
  const points=[]
  for(let i=0;i<n;i++){
    const k=a+TAU*i/n,rate=.94+.11*r()
    points.push([Math.cos(k)*rate,Math.sin(k)*rate*depth])
  }
  function at(i,d,h){const p=points[i%n];return v(x+p[0]*d,h,z+p[1]*d)}
  for(let i=0;i<n;i++){
    const top=y+height
    const a=at(i,rad,top),b=at(i+1,rad,top),d=at(i,width,bottom),e=at(i+1,width,bottom)
    const cc=tint(c,.92+r()*.14)
    g.tri(cc,a,v(x,top,z),b)
    g.tri(tint(cc,.85),a,b,d)
    g.tri(tint(cc,.81),d,b,e)
    if(low<bottom)g.quad(pick(r,earth),d,e,at(i+1,width*1.04,low),at(i,width*1.04,low))
  }
}
function tree(g,r,x,y,z,s,type=0){
  const c=pick(r,leafColors)
  g.cyl('#684633',x,y+.45*s,z,.105*s,.94*s,.069*s,6)
  if(type===1){
    g.cyl(c,x,y+.824*s,z,.441*s,.96*s,.09*s,7)
    g.cyl(tint(c,1.12),x,y+1.21*s,z,.35*s,.81*s,.045*s,7)
    g.cyl(tint(c,1.32),x,y+1.48*s,z,.263*s,.641*s,.016*s,7)
  }else{
    g.ball(c,x,y+1.32*s,z,.54*s,.765*s,.53*s,[r(),r(),0])
    g.ball(tint(c,1.21),x+.282*s,y+1.269*s,z+.13*s,.379*s,.497*s,.34*s)
    g.ball(tint(c,1.41),x-.084*s,y+1.74*s,z-.048*s,.445*s,.438*s,.433*s)
  }
}
function grass(g,r,x,y,z,s,c){
  for(let i=-1;i<=1;i++){
    g.cyl(c,x+i*.083*s,y+s*.128,z,.044*s,(.21+.16*r())*s,.008*s,4,[r()*.39,i,-i*.5])
  }
}
function cactus(g,r,x,y,z,s){
  const c='#287461'
  g.cyl(c,x,y+.42*s,z,.106*s,.93*s,.114*s,7)
  g.ball('#488b51',x,y+.882*s,z,.115*s,.102*s,.115*s)
  for(const d of [-1,1]){
    g.rod(c,v(x,y+.263*s,z),v(x+s*d*.26,y+.45*s,z),s*.076)
    g.cyl('#3b885b',x+s*d*.26,y+.527*s,z,.07*s,.207*s,.088*s,7)
    g.ball('#ff5835',x+s*d*.26,y+.65*s,z,.067*s)
  }
}
function cabin(g,w,r,x,y,z,s,wall,roof,rotate=false,high=1){
  const h=.91*s*high,hw=.689*s
  g.box(wall,x,y+h*.5,z,hw*2,h,1.01*s)
  g.box('#a35133',x,y+.105*s,z,hw*2+.018,.202*s,1.026*s)
  for(const a of [-1,1]){
    g.box(roof,x,y+h+.15*s,z+a*.312*s,1.673*s,.117*s,.785*s,[a*.471,0,0])
    g.box(tint(roof,.74),x,y+h+.015*s,z+a*.658*s,1.7*s,.086*s,.071*s)
    g.tri(wall,v(x+hw*a,y+h,z-.531*s),v(x+hw*a,y+h,z+.531*s),v(x+hw*a,y+h+.317*s,z))
    for(const d of [1,-1]){
      g.box('#5e3225',x+.429*s*d,y+h*.594,z+a*.514*s,.253*s,.304*s,.019*s)
      w.box('#ffe1a3',x+.429*s*d,y+h*.594,z+a*.528*s,.174*s,.222*s,.024*s)
    }
    g.box('#663722',x,y+.306*s,z+a*.534*s,.305*s,.604*s,.051*s)
    g.box('#533329',x+a*.701*s,y+h*.62,z,.021*s,.339*s,.352*s)
    w.box('#ffc473',x+a*.721*s,y+h*.62,z,.021*s,.246*s,.228*s)
  }
  g.box(tint(wall,.815),x+.391*s,y+h+.293*s,z-.122*s,.168*s,.641*s,.178*s)
  g.box(roof,x+.391*s,y+h+.627*s,z-.122*s,.243*s,.093*s,.236*s)
}
function tower(g,w,x,z,s){
  const y=-.14
  g.box('#f1cc92',x,y+1.062*s,z,.877*s,2.13*s,.851*s)
  for(let i=0;i<3;i++)g.box('#a24b31',x,y+(.768+.689*i)*s,z,.98*s,.124*s,.982*s)
  for(const a of [-1,1]){
    g.box('#5e4935',x,y+1.804*s,z+a*.428*s,.372*s,.425*s,.052*s)
    w.box('#ffd35f',x,y+1.788*s,z+a*.458*s,.229*s,.234*s,.052*s)
    g.box('#5e4935',x+.442*s*a,y+1.804*s,z,.061*s,.425*s,.388*s)
    g.cyl('#63332e',x,y+1.101*s,z+a*.43*s,.224*s,.053*s,.224*s,12,[PI/2,0,0])
    w.cyl('#ffe0a0',x,y+1.101*s,z+a*.463*s,.185*s,.014*s,.185*s,16,[PI/2,0,0])
    g.box('#6c4235',x,y+1.176*s,z+a*.481*s,.029*s,.135*s,.017*s)
    g.box('#6c4235',x+.05*s,y+1.084*s,z+a*.481*s,.111*s,.023*s,.017*s)
  }
  g.cyl('#bc4924',x,y+2.439*s,z,.802*s,.61*s,.12*s,4,[0,PI/4,0])
  g.rod('#633a2a',v(x,y+2.731*s,z),v(x,y+3.217*s,z),.025)
  g.tri('#ff7141',v(x,y+2.947*s,z),v(x,y+3.24*s,z),v(x+s*.538,y+3.123*s,z))
}
function llama(g,x,y,z,s,d=1){
  const cream='#fff4cc',leg='#d6b380'
  g.ball(cream,x,y+.45*s,z,.429*s,.283*s,.22*s,null,1)
  for(const a of [-1,1])for(const b of [-1,1]){
    g.cyl(leg,x+a*.235*s,y+.175*s,z+b*.099*s,.044*s,.425*s,.066*s,6)
    g.box('#624835',x+a*.235*s,y+.018*s,z+b*.099*s,.081*s,.089*s,.088*s)
  }
  const xx=x+d*.365*s
  g.rod(cream,v(x+d*.236*s,y+.411*s,z),v(xx,y+.98*s,z),.161*s,.121*s,8)
  g.ball(cream,xx,y+1.02*s,z,.208*s,.161*s,.144*s)
  g.ball(leg,xx+d*.15*s,y+.982*s,z,.109*s,.09*s,.11*s)
  for(const a of [-1,1]){
    g.cyl(cream,xx-.064*s*d,y+1.17*s,z+a*.055*s,.053*s,.242*s,.015*s,5,[a*.13,0,.13*d])
    g.ball('#322727',xx+.042*d*s,y+1.063*s,z+a*.125*s,.025*s)
  }
  g.box('#dc3c32',x,y+.637*s,z,.331*s,.214*s,.475*s)
  g.box('#f9bb4c',x,y+.65*s,z,.091*s,.22*s,.487*s)
  g.box('#158579',x,y+.561*s,z,.334*s,.043*s,.486*s)
}
function fiesta(g,r,a,b,drop,count){
  const pt=u=>{const t=a.clone().lerp(b,u);t.y-=Math.sin(u*PI)*drop;return t}
  for(const t of [a,b])g.cyl('#72462e',t.x,(t.y-.182)*.5,t.z,.047,t.y+.185,.039,8)
  for(let i=0;i<count;i++){
    const x=pt(i/count),y=pt((i+1)/count),z=pt((i+.5)/count)
    z.y-=.198+r()*.102
    g.rod('#66362c',x,y,.012,.012,5)
    g.tri(pick(r,['#ce3f32','#ffc33d','#008d89','#f7edcd','#ea5735']),x,y,z)
  }
}

function mesa(g,r){
  // Rounded mesa, cut out where the river gorge crosses under the southern span.
  const perimeter=[]
  for(let i=0;i<22;i++){
    const a=i/21*PI
    perimeter.push([Math.cos(a)*16,-.45-Math.sin(a)*10.2])
  }
  perimeter.push([-16,1],[-15.75,3.5],[-14.5,6.1],[-12,8.4],[-8,9.75],[-6,9.3],[-5.2,8],[-5.05,6],[-4.13,4.53],[-2.83,3.15],[-1.69,2.69],[.41,2.63],[1.42,3.36],[2.78,4.65],[4.36,5.44],[4.64,6.36],[4.92,8.56],[6.9,10],[9.94,9.46],[13,8.61],[14.74,6.36],[16.55,4.14],[16.39,2.21])
  const shape=new T.Shape(perimeter.map(([x,z])=>new T.Vector2(x,-z)))
  const geo=new T.ShapeGeometry(shape)
  geo.rotateX(-PI/2)
  g.geo(geo.toNonIndexed(),'#95aa54',0,-.173,0,1,1,1)
  for(let i=0;i<perimeter.length;i++){
    const a=perimeter[i],b=perimeter[(i+1)%perimeter.length]
    const p=(pt,y,f=1)=>v(pt[0]*f,y,pt[1]*f)
    for(const [h,h2,k,k2,c] of [[-.179,-.426,1,1.006,pick(r,meadow)],[-.424,-.687,1.006,1.001,'#96603d'],[-.685,-1.274,1.001,1.011,pick(r,earth)],[-1.27,-2.67,1.011,.986,pick(r,earth)],[-2.659,-4.59,.986,1.046,'#865740']]){
      g.quad(c,p(a,h,k),p(b,h,k),p(b,h2,k2),p(a,h2,k2))
    }
  }
}
function bird(parent){
  const g=new Paint()
  g.ball('#172f32',0,0,0,.153,.094,.38)
  g.ball('#fff8df',0,.039,.227,.122,.081,.163)
  for(const a of [-1,1]){
    g.tri('#172f32',v(0,.03,.22),v(a*1.24,.25,.14),v(a*.74,.102,-.21))
    g.tri('#182f35',v(0,.03,.22),v(a*.74,.102,-.21),v(0,0,-.195))
    for(let j=0;j<4;j++)g.tri('#1a2b32',v(a*.75,.13,.08),v(a*(1.26-.03*j),.256,.21-j*.091),v(a*.723,.126,-.064*j))
    g.tri('#f0e6cb',v(a*.344,.09,.16),v(a*.759,.17,.111),v(a*.434,.09,-.061))
  }
  return g.make(parent,{double:true,cast:false})
}
export function landscape(scene,curves,staticScene=scene){
  const world=node(staticScene),r=seed(34099),far=new Paint(),middle=new Paint(),g=new Paint(),w=new Paint(),light=[],shade=[]
  // Three folded ranges, high snow, translucent distant haze and stepped fields.
  for(let i=-5;i<=7;i++){
    peak(far,r,i*8,-32-r()*7,6+r()*6,7+r()*9,'#547987',true)
  }
  for(const [x,z,h,radius] of [[-23,-24,14,12],[-12,-23,9.4,10],[-4,-22,10,11],[5,-20,8,11],[10,-24,10.2,10],[23,-25,12.56,12],[29,-22,12,10],[36,-17,8,13]]){
    peak(far,r,x,z,h,radius,'#3a626f')
  }
  for(let i=-4;i<=6;i++)peak(far,r,i*7.7,-17-r()*3,4.1+r()*4.6,7.9,'#295e5b',false)
  for(const s of [-1,1])for(let i=0;i<5;i++){
    peak(far,r,s*(23+r()*5),i*7-14,4.7+5.6*r(),7+r()*4,'#396752',false)
  }
  for(let i=-5;i<=5;i++){
    peak(far,r,i*7.8,32+r()*7.5,9.21+r()*5.9,10+r()*5,'#4e7580',true)
    peak(far,r,i*7.6,22+r()*6,5.16+r()*4.54,7.4+r()*5,'#366b5e',false)
  }
  far.make(world,{double:true,cast:false,receive:false})
  for(const [x,z,rad,levels] of [[-15,-10,7.3,4],[-4,-13.84,7.67,5],[8.4,-13.64,7.3,4],[16,-8,6,5],[-19,.12,5,4],[19,.9,5,4],[17.8,8.2,3.8,3],[-16,10.4,3.76,3]]){
    for(let j=0;j<levels;j++){
      const size=rad*(1-j/(levels+.84))
      hill(middle,r,x,z,-.402+j*.677,size*.98,size+.211,-.446+j*.677,.227,pick(r,['#acb24b','#8ea545','#6b9845','#9dae4a','#c0b249']),.774,-1.881+j*.677)
    }
    for(let i=0;i<7;i++){
      tree(middle,r,x+(r()-.5)*2.41,-.41+(levels-1)*.677,z+(r()-.5)*1.7,.47+r()*.69,r()>.5?1:0)
    }
  }
  for(const side of [-1,1])for(let i=0;i<37;i++){
    tree(middle,r,side*(17+r()*4),-2.96,-11+r()*25,1.2+r()*1.65,1)
  }
  for(let i=0;i<32;i++)tree(middle,r,-17+34*r(),.08,-10.25-r()*1.5,.84+r()*.92,i%2)
  for(let i=0;i<24;i++)tree(middle,r,r()*31-16,.05,18.35+r()*3,1.14+r()*1.39,1)
  const bankR=seed(41801)
  for(let i=-3;i<=3;i++){
    hill(middle,bankR,i*6.1,20.61,.1,5,6.34,-.45,.05,'#5b8d4b',.713,-4.22)
  }
  for(const sign of [-1,1])for(let i=-3;i<=3;i++){
    hill(middle,bankR,sign*20.63,i*5.06,-2.95,4.18,5.36,-3.25,.28,'#33765d',.941,-4.22)
  }
  middle.make(world,{double:true,cast:false})
  mesa(g,r)
  // Winding painted tracks and rough pasture are planned together to keep sightlines open.
  const pathPoints=curves.flatMap(c=>c.getPoints(24))
  const clear=(x,z,rr)=>pathPoints.every(p=>(p.x-x)**2+(p.z-z)**2>rr**2)
  for(let i=0;i<379;i++){
    const x=(r()-.5)*30,z=(r()-.5)*18.7
    if((x/15.5)**2+(z/9.62)**2>.95||(Math.abs(x)<5.2&&z>2.12)||!clear(x,z,.85))continue
    const size=.095+r()*.45
    g.cyl(pick(r,meadow),x,-.162,z,size,.018,size*.942,7)
    if(i%6===1 && clear(x,z,1.34)){
      const s=.413+r()*.63
      if(i%4===1)cactus(g,r,x,-.132,z,s)
      else tree(g,r,x,-.155,z,s,i%3===1?1:0)
      shade.push([x,-.14,z,s*1.43,s])
    }else if(i%3===0){
      g.ball(pick(r,['#79874d','#bd9569','#c29765','#7d8751']),x,-.152,z,size,size*.495,size*.849,[r()*.4,r(),0])
    }else grass(g,r,x,-.16,z,.46+r()*.83,pick(r,['#eaaf30','#689240','#65863c','#ead95b']))
  }
  for(const [x,z,scale] of [[-13.5,1.2,.73],[-14.4,.26,.69],[-12.7,-2.9,.71],[-7.27,-7.63,.79],[-5.3,-7.66,.68],[5.73,-7.98,.79],[7.44,-7.94,.74],[9.16,-7.54,.61],[12.36,-3.38,.71],[13.7,-.29,.88],[14.26,1.59,.64],[6.97,6.93,1.1],[8.95,6.414,.87],[-7.1,6.67,.96],[-8.95,6.33,.74],[-10.42,5.6,.764],[-.98,-1.96,1.07],[.94,-1.78,.829],[2.6,-2.05,.847],[4.04,-2.94,.847],[.279,-3.381,.806],[-1.3,-3.48,.742],[9.421,1.57,.73],[7.95,1.44,.71]]){
    cabin(g,w,r,x,-.154,z,scale,pick(r,['#fff1c8','#f6d496','#f5b46e','#e18d58','#eed8aa']),pick(r,['#af442b','#ba4526','#ce5830','#994531']),false,.9+r()*.61)
    shade.push([x,-.138,z,2.346*scale,1.779*scale])
  }
  tower(g,w,1.83,-3.33,.99)
  tower(g,w,13.312,-1.959,.956)
  for(const [x,z,s,d] of [[-9.08,2.387,1,1],[-8.1,2.09,.74,-1],[7.19,-2.93,.928,1],[-4.4,1.943,.93,1]]){
    llama(g,x,-.132,z,s,d)
    shade.push([x,-.131,z,s*1.1,s*.57])
  }
  fiesta(g,r,v(-4.07,1.327,-2.461),v(.104,1.65,-1.091),.369,14)
  fiesta(g,r,v(.104,1.65,-1.091),v(3.8,1.49,-1.362),.363,12)
  fiesta(g,r,v(5.203,1.991,7.25),v(9.18,2.49,5.78),.471,12)
  fiesta(g,r,v(-8.404,1.88,7.45),v(-5.385,1.492,6.91),.36,10)
  for(const {x,z,color} of Object.values(towns)){
    const dz=z<0?-.91:.91
    g.box('#8b4d2c',x,-.051,z+dz,2.23,.184,.531)
    for(let i=0;i<16;i++)g.box(i%2?'#dca165':'#cb8b50',x+.139*(i-7.5),.058,z+dz,.13,.047,.578)
    for(const d of [-1,1]){
      const u=x+d*.963
      g.cyl('#3e4c41',u,.403,z+dz,.039,.771,.033,7)
      g.box('#35443d',u,.874,z+dz,.157,.264,.157)
      w.box('#ffd275',u,.869,z+dz,.164,.163,.164)
      g.cyl('#633e2d',u,1.057,z+dz,.163,.105,.041,6)
      light.push(glow(world,u,.881,z+dz,.872,'#ff9e34',.23))
    }
  }
  for(let i=0;i<6;i++){
    const x=(i-2.5)*1.12
    if(Math.abs(x)<1.39)continue
    tree(g,r,x,-.139,-4.69,.65+r()*.3,1)
  }
  // Gorse and red kantuta-shaped blossoms grow at the edge of the cut.
  for(const [cx,cz] of [[-5.13,4.72],[-3.85,3.55],[-2.68,2.68],[-.89,2.27],[.87,2.27],[2.32,3.51],[3.69,4.78],[5.09,7.39],[-6.1,7.76],[7.94,4.14],[-10.37,4.18]]){
    for(let i=0;i<7;i++){
      const x=cx+.923*(r()-.5),z=cz+.52*(r()-.59)
      if(!clear(x,z,.88))continue
      const h=.114+r()*.238
      g.ball(pick(r,['#9fa847','#6a8942','#547f36']),x,-.096,z,.095,h,.179)
      g.ball(i%2?'#ffc444':'#e95737',x,h-.092,z,.061,.083,.059)
    }
  }
  g.make(world,{double:true})
  const windows=w.make(world,{unlit:true})
  shadows(world,shade)
  const back=new Paint()
  for(let i=0;i<21;i++){
    const side=i%2===1?1:-1,x=side*(9+r()*10),z=9.95+r()*7
    back.ball(pick(r,leafColors),x,-3.537,z,2+r()*2,r()*2.75,1.51,[r(),r(),0],1)
  }
  back.make(world,{double:true,cast:false})
  const water=new T.Mesh(new T.PlaneGeometry(170,160),new T.MeshLambertMaterial({color:'#2da8a3',flatShading:true}))
  water.rotation.x=-PI/2;water.position.y=-3.596;water.receiveShadow=true;world.add(water)
  const ripples=new Paint()
  for(let i=0;i<155;i++)ripples.box(pick(r,['#70d1c2','#4fb6ad','#4dafa0']),r()*44-22,-3.558,1+r()*21,r()*.75+.16,.013,.018+r()*.052)
  const surface=ripples.make(world,{cast:false})
  const birds=[bird(world),bird(world),bird(world)]
  return {
    season(i){
      sky(scene,i)
      light.forEach(l=>l.material.opacity=[.28,.17,.26,.74,1][i])
      windows.material.color.set(['#ffe6bd','#ffdab0','#ffdc96','#ffddaa','#ffcb7e'][i])
    },
    update(time,hideBirds=false){
      for(const [i,b] of birds.entries()){
        b.visible=!hideBirds
        const t=time*.107+i*.071
        b.position.set(6+Math.sin(t)*13-i,5.81+Math.sin(t*3)*.633-i*.467,-8+Math.cos(t)*3.9)
        b.rotation.set(.03,PI/2+t*.3,.2*Math.sin(time*.67+i*.27))
        b.scale.setScalar(.77-i*.149)
      }
      surface.position.x=Math.sin(time*.71)*.397
      surface.position.z=Math.cos(time*.598)*.217
    }
  }
}
