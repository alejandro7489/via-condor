import * as T from 'three'
import {Paint,PI,TAU,node,v,glow,tint,shadows,seed} from './paint.js'
const red='#dc3e25',maroon='#85251c',iron='#233338',brass='#ffc45c',cream='#ffefc0',dark='#111f25',petrol='#126059'
const axisX=[0,0,-PI/2],axisZ=[PI/2,0,0]
function carriage(parent){
  const group=node(parent),wheels=[]
  const m=new Paint()
  m.box(iron,0,.43,0,2.58,.22,1.06)
  m.box(brass,0,.58,0,2.58,.087,1.18)
  m.box('#cd6230',0,1.06,0,2.42,.91,1.08)
  m.box('#853628',0,.77,0,2.46,.24,1.11)
  for(let i=-6;i<=6;i++)m.box('#e4913f',i*.182,.97,0,.17,.5,1.12)
  for(const side of [-1,1]){
    for(let i=-2;i<=2;i++){
      m.box(petrol,i*.438,1.345,side*.55,.39,.355,.07)
      m.box('#194146',i*.438,1.358,side*.58,.31,.25,.03)
      m.box('#ffe29a',i*.438,1.38,side*.60,.29,.175,.013)
      m.box('#1a4846',i*.438,1.379,side*.611,.019,.186,.01)
    }
    m.box(cream,0,1.13,side*.57,2.42,.045,.065)
    m.box(petrol,0,.724,side*.56,2.45,.16,.06)
    for(let i=-5;i<=5;i++)m.box(brass,i*.212,.724,side*.598,.086,.086,.024,[0,0,PI/4])
    for(const x of [-1.17,1.17])m.box(maroon,x,1.09,side*.56,.093,.94,.06)
    m.box(cream,0,.965,side*.594,.404,.216,.035)
    for(const d of [-1,1]){
      m.bar(maroon,v(d*.199,1.059,side*.62),v(0,.921,side*.62),.018,.01)
    }
    m.box(iron,side*1.39,.44,0,.35,.11,.20)
  }
  m.box('#123836',0,1.58,0,2.68,.14,1.28)
  for(let i=-4;i<=4;i++){
    m.box(petrol,0,1.71-i*i*.0054,i*.143,2.62,.091,.156,[-i*.07,0,0])
  }
  for(const x of [-.79,.79])wheels.push(wheel(group,x,.273,.25,false))
  m.make(group)
  shadows(group,[[0,.004,0,3.2,1.18]])
  return {group,wheels}
}
function wheel(group,x,y,r,spokes=true){
  const axle=node(group,x,y,0)
  const m=new Paint()
  m.cyl(iron,0,0,0,r*.31,.97,r*.31,8,axisZ)
  for(const s of [-1,1]){
    m.cyl(dark,0,0,.445*s,r,.128,r,22,axisZ)
    m.cyl(spokes?maroon:iron,0,0,.518*s,r*.82,.042,r*.82,20,axisZ)
    m.ring(spokes?'#eb6442':'#778483',0,0,.545*s,r*.818,r*.091,[0,0,0],20)
    if(spokes)for(let i=0;i<5;i++)m.box('#db5230',0,0,.545*s,r*1.49,r*.11,.045,[0,0,i*PI/5])
    m.cyl(brass,0,0,.574*s,r*.232,.079,r*.232,12,axisZ)
  }
  m.make(axle)
  return {axle,r}
}
function engine(group){
  const b=new Paint(), light=new Paint()
  b.box(dark,0,.46,0,2.93,.25,.88)
  b.box(red,0,.616,0,2.97,.14,1.23)
  b.box(brass,0,.692,0,2.93,.057,1.22)
  b.box(maroon,1.44,.434,0,.135,.31,1.32)
  for(const z of [-.46,.46]){
    b.cyl(iron,1.59,.52,z,.115,.19,.115,12,axisX)
    b.cyl('#322127',1.688,.52,z,.137,.045,.14,12,axisX)
  }
  for(let i=-4;i<=4;i++){
    b.bar(red,v(1.47,.4,i*.131),v(1.85-.08*Math.abs(i),.122,i*.158),.071,.048)
  }
  for(const s of [-1,1])b.bar(maroon,v(1.88,.113,0),v(1.55,.114,s*.68),.081,.083)
  // Boiler, copper bands, steam dome and bell.
  b.cyl('#174447',.47,1.106,0,.426,1.86,.426,32,axisX)
  for(const x of [-.28,.245,.862,1.24]){
    b.cyl(x===1.24?iron:brass,x,1.106,0,.444,.059,.444,32,axisX)
  }
  for(const s of [-1,1]){
    b.rod(brass,v(-.32,1.245,s*.45),v(1.26,1.245,s*.45),.021)
    for(const x of [-.28,.245,.862,1.24])b.rod(brass,v(x,1.2,s*.39),v(x,1.245,s*.46),.022)
    b.box('#20484a',1.077,.647,s*.469,.45,.304,.195)
  }
  b.cyl(iron,1.344,1.106,0,.454,.19,.443,32,axisX)
  b.cyl(dark,1.454,1.106,0,.399,.053,.399,32,axisX)
  b.ring(brass,1.48,1.106,0,.387,.024,[0,PI/2,0])
  for(let i=0;i<12;i++){
    const a=TAU*i/12
    b.cyl('#da8e3d',1.491,1.106+Math.cos(a)*.313,Math.sin(a)*.313,.025,.027,.025,6,axisX)
  }
  // Warm headlight and the small lamp over the smokebox.
  b.cyl(brass,1.522,1.106,0,.209,.131,.224,24,axisX)
  light.cyl('#fff6c3',1.594,1.106,0,.179,.025,.179,24,axisX)
  b.box(brass,1.223,1.595,0,.28,.224,.258)
  b.cyl(dark,1.374,1.609,0,.112,.067,.112,12,axisX)
  light.cyl('#ffde81',1.413,1.609,0,.08,.016,.08,12,axisX)
  b.cyl(iron,.889,1.672,0,.147,.449,.112,18)
  b.cyl('#143539',.889,1.955,0,.124,.251,.248,20)
  b.cyl(brass,.889,2.085,0,.254,.056,.254,20)
  b.cyl(iron,.889,2.141,0,.268,.069,.268,22)
  b.cyl(dark,.889,2.18,0,.21,.01,.21,20)
  b.cyl(red,-.046,1.538,0,.19,.199,.171,16)
  b.ball(red,-.046,1.64,0,.18,.107,.18,null,1)
  b.cyl(brass,-.046,1.603,0,.185,.052,.185,16)
  b.cyl(brass,.396,1.64,0,.115,.181,.06,14)
  b.cyl(brass,.396,1.545,0,.144,.044,.12,14)
  b.ball(brass,.396,1.75,0,.062)
  // Enamel cab. Geometric textile trim wraps both sides.
  b.box(red,-.908,1.205,0,1.088,1.043,1.088)
  b.box(maroon,-.908,1.833,0,1.124,.39,1.133)
  for(const s of [-1,1]){
    const z=s*.554
    b.box(brass,-.914,1.546,z,.788,.517,.067)
    b.box('#11373c',-.914,1.537,z+s*.025,.692,.418,.07)
    b.box('#f7ba63',-.895,1.562,z+s*.063,.62,.31,.015)
    b.box('#ffe2a7',-.895,1.526,z+s*.072,.62,.184,.013)
    b.box('#672d23',-.912,1.533,z+s*.093,.05,.447,.045)
    b.box(brass,-.922,1.223,z,1.16,.058,.116)
    b.box(maroon,-.922,.746,z,1.147,.093,.085)
    b.box(cream,-.922,.986,z,.239,.239,.045,[0,0,PI/4])
    b.box(petrol,-.922,.986,z+.032*s,.145,.145,.035,[0,0,PI/4])
    for(const d of [-1,1])b.box(brass,-.922+d*.284,.986,z,.238,.048,.046)
    b.box(iron,-.358,1.689,s*.312,.045,.286,.271)
    b.box('#ffda99',-.329,1.692,s*.312,.024,.21,.21)
    for(const x of [-1.441,-.373])b.box('#fc5330',x,1.342,z,.068,1.185,.065)
    b.box(brass,-1.423,.51,s*.68,.285,.055,.25)
  }
  b.box('#142e34',-.907,1.977,0,1.51,.118,1.433)
  b.box(brass,-.907,2.02,0,1.52,.05,1.452)
  for(let i=-5;i<=5;i++)b.box('#195057',-.907,2.195-i*i*.005,i*.134,1.524,.091,.148,[-i*.07,0,0])
  b.box(dark,-1.585,.416,0,.446,.102,.211)
  b.make(group)
  light.make(group,{unlit:true})
  const lamp=glow(group,1.648,1.106,0,1.44,'#ffad39',.69)
  const wheels=[wheel(group,-.902,.366,.349),wheel(group,-.124,.366,.349),wheel(group,.701,.26,.245),wheel(group,1.213,.26,.245)]
  const rods=node(group),r=new Paint()
  for(const s of [-1,1]){
    r.box('#dfbb80',-.543,0,s*.636,.952,.069,.067)
    for(const x of [-.901,-.124])r.cyl(maroon,x,0,s*.647,.069,.086,.065,10,axisZ)
  }
  r.make(rods)
  shadows(group,[[0,.006,0,3.8,1.58]])
  return {lamp,wheels,rods}
}
export function locomotive(parent){
  const group=node(parent),model=node(group)
  const {lamp,wheels,rods}=engine(model)
  const trailer=carriage(parent)
  let distance=0
  const smokeNode=node(parent)
  const smokeGeo=new T.IcosahedronGeometry(1,1)
  const rand=seed(23412)
  const puffs=Array.from({length:11},(_,i)=>{
    const m=new T.Mesh(smokeGeo,new T.MeshLambertMaterial({color:'#fff7de',transparent:true,opacity:.5,depthWrite:false,flatShading:true}))
    smokeNode.add(m)
    return {m,off:i/11,r:rand(),origin:null}
  })
  const chim=v(.889,2.167,0)
  const root=v()
  function setPose(obj,curve,t,dir,s){
    const u=Math.max(0,Math.min(1,t))
    const p=curve.getPointAt(u), tangent=curve.getTangentAt(u)
    obj.position.copy(p).addScaledVector(tangent,(t-u)*curve.getLength())
    obj.rotation.y=Math.atan2(-tangent.z*dir,tangent.x*dir)
    obj.scale.setScalar(s)
    obj.position.y=.025
  }
  return {
    group,car:trailer.group,
    place(curve,t,dir=1,s=1,travel=0,rear=null){
      distance+=travel
      setPose(group,curve,t,dir,s)
      if(rear)setPose(trailer.group,rear.c,rear.t,rear.d,s)
      else setPose(trailer.group,curve,t-3.035*s/curve.getLength()*dir,dir,s)
      for(const {axle,r} of wheels)axle.rotation.z=-distance/r
      for(const {axle,r} of trailer.wheels)axle.rotation.z=-distance/r
      rods.position.set(.132*Math.sin(distance/.349),.366+.132*Math.cos(distance/.349),0)
    },
    update(time,night,reduce,hero,cab=false){
      model.position.y=reduce?0:.007*Math.sin(time*4.4)
      lamp.material.opacity=.63+.25*night
      if(reduce||cab){smokeNode.visible=false;return}
      smokeNode.visible=true
      group.updateMatrixWorld()
      root.copy(chim).applyMatrix4(group.matrixWorld)
      const scale=group.scale.x
      for(const a of puffs){
        const f=(time*(hero?.26:.4)+a.off)%1
        if(!a.origin||f<a.last||a.origin.distanceToSquared(root)>19)a.origin=root.clone()
        a.last=f
        const k=scale*(hero?1:.78)
        const size=(.104+.532*f)*k*(.9+a.r*.35)
        a.m.position.copy(a.origin)
        a.m.position.x+=((hero?f*f*3.21:f*.62)+f*.22+.161*Math.sin(12*f+a.r))*k
        a.m.position.y+=(2.26*f+.085*a.r)*k
        a.m.position.z+=Math.sin(f*4+a.r*8)*.16*k
        a.m.rotation.y=f*2.8
        a.m.material.opacity=(1-f)*.66*(hero?1:.68)
        a.m.scale.set(size*1.34,size,size)
      }
    }
  }
}
