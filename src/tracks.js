import * as T from 'three'
import {Paint,v,PI,col,TAU,mix,seed,pick,tint} from './paint.js'
import {tracks,towns} from './railway.js'
const WIDTH=.572
const wood=['#7e4228','#a7633c','#86452a','#a5673f']
function viaduct(g,curve,r){
  // Arch by arch, across the river. Bridge points follow the curve of the rails.
  const width=1.66
  const p=(u,y,z=0)=>{
    const t=curve.getTangentAt(u),x=curve.getPointAt(u)
    return x.add(v(t.z*z,y,-t.x*z))
  }
  const piers=5
  const deck=-.43
  for(let i=0;i<36;i++){
    const a=i/36,b=(i+1)/36
    const d=p(a,-.236),e=p(b,-.236)
    const t=d.clone().lerp(e,.5),y=Math.atan2(e.z-d.z,d.x-e.x)
    const len=d.distanceTo(e)+.026
    g.box('#795542',t.x,-.296,t.z,len,.32,width,[0,y,0])
    for(const side of [-1,1]){
      const f=p((a+b)/2,-.255,side*.849)
      g.box(i%2?'#c59969':'#d9a874',f.x,-.24,f.z,len,.143,.116,[0,y,0])
      g.box('#88472e',f.x,-.376,f.z,len,.093,.102,[0,y,0])
    }
  }
  for(let i=0;i<=piers;i++){
    const u=i/piers,foot=p(u,0)
    g.cyl('#945540',foot.x,-2.37,foot.z,.968,3.93,.55,8)
    g.box('#bf8259',foot.x,-2.36,foot.z,.981,.245,1.852)
    g.box('#d5a173',foot.x,-1.797,foot.z,.695,.145,1.76)
    if(i===piers)break
    // Stone voussoirs, each slightly different.
    for(let a=0;a<15;a++){
      const s0=a*PI/15,s1=(a+1)*PI/15
      const m=(s,k,z)=>p((i+.5-k*Math.cos(s))/piers,-1.91+Math.sin(s)*k*2.51,z)
      for(const side of [1,-1]){
        const w=side*.756
        g.quad('#98553c',m(s0,.47,w),m(s1,.47,w),p((i+.5-.47*Math.cos(s1))/piers,deck,w),p((i+.5-.47*Math.cos(s0))/piers,deck,w))
        g.quad(pick(r,['#dba36d','#c88957','#e4b27b','#bc8356']),m(s0,.36,w*1.037),m(s1,.36,w*1.037),m(s1,.476,w*1.037),m(s0,.476,w*1.037))
      }
      g.quad('#693f34',m(s0,.362,-.786),m(s1,.362,-.786),m(s1,.362,.786),m(s0,.362,.786))
    }
  }
}
function sign(g,pt,u,t,r){
  const x=pt.x+t.z*u,z=pt.z-t.x*u
  g.cyl('#533929',x,.357,z,.054,.955,.043,8)
  g.box('#f3ba55',x,.777,z,.277,.277,.088,[0,0,PI/4])
  g.box('#b34523',x,.777,z+.006,.166,.166,.1,[0,0,PI/4])
}
function railGlow(curve){
  const edges=new Paint()
  const point=(u,z,y)=>{
    const p=curve.getPointAt(u),t=curve.getTangentAt(u)
    return v(p.x+t.z*z,y,p.z-t.x*z)
  }
  const n=32
  for(let i=0;i<n;i++){
    const a=.065+.87*i/n,b=.065+.87*(i+1)/n
    for(const side of [-1,1]){
      const c=side*.431,d=side*.531
      edges.quad('#ffffff',point(a,c,.046),point(b,c,.046),point(b,d,.046),point(a,d,.046))
    }
  }
  const m=edges.make(null,{unlit:true,double:true})
  m.material.color.set('#ffe15d')
  m.visible=false
  return m
}
export function railway(parent,moving=parent){
  const r=seed(923)
  const g=new Paint(), curves=[], beams=[],blocks=[],highlights=[]
  for(const [id,[a,b,x1,z1,x2,z2]] of tracks.entries()){
    const {x:xa,z:za}=towns[a],{x:xb,z:zb}=towns[b]
    const line=new T.CubicBezierCurve3(v(xa,0,za),v(x1,0,z1),v(x2,0,z2),v(xb,0,zb))
    curves.push(line)
    if(!id)viaduct(g,line,r)
    const len=line.getLength(), n=Math.round(len/.354)
    for(let i=0;i<n;i++){
      const u=(i+.5)/n,p=line.getPointAt(u),t=line.getTangentAt(u)
      const y=Math.atan2(-t.z,t.x)
      if(id!==0)g.box('#857051',p.x,-.161,p.z,len/n+.04,.062,1.13,[0,y,0])
      g.box(pick(r,wood),p.x,-.086,p.z,.148,.094,1.063,[0,y,0])
      if(i%3===1 && id===0){
        for(const s of [-1,1])g.box('#503d2b',p.x+t.z*.638*s,-.118,p.z-t.x*.638*s,.101,.052,.244,[0,y,0])
      }
      for(const s of [-1,1]){
        const x=p.x+s*t.z*.363,z=p.z-s*t.x*.363
        g.box('#3c3d38',x,-.025,z,len/n+.028,.081,.082,[0,y,0])
        g.box('#b4aaa0',x,.015,z,len/n+.019,.023,.065,[0,y,0])
        if(id<1)g.box('#544134',p.x+s*t.z*.729,-.125,p.z-s*t.x*.729,len/n+.023,.092,.092,[0,y,0])
      }
    }
    const beam=railGlow(line)
    moving.add(beam);highlights.push(beam)
    const stop=new Paint()
    for(const u of [.34,.66]){
      const p=line.getPointAt(u),t=line.getTangentAt(u)
      for(const s of [-1,1]){
        const x=p.x+s*t.z*.45,z=p.z-s*t.x*.45
        stop.box('#5c3325',x,.255,z,.078,.69,.082)
      }
      const ang=Math.atan2(-t.z,t.x)
      stop.box('#ed502b',p.x,.51,p.z,.15,.272,1.31,[0,ang,0])
      for(let i=-2;i<=2;i++)stop.box('#fff6db',p.x+i*t.z*.24,.508,p.z-i*t.x*.24,.154,.276,.117,[.38,ang,0,'YXZ'])
    }
    const block=stop.make(parent);block.visible=false;blocks.push(block)
  }
  g.make(parent,{double:true})
  const dots=new Paint()
  for(let i=0;i<4;i++){
    const d=new Paint()
    for(const s of [1,-1])d.bar('#fff6bd',v(-.173,.111,.159*s),v(.09,.111,0),.087,.073)
    const m=d.make(moving,{unlit:true,double:true})
    m.visible=false;beams.push(m)
  }
  let active=-1,dir=1
  return {
    curves,
    close(ids){
      for(const [i,m] of blocks.entries())m.visible=ids.includes(i)
    },
    highlight(choice){
      const id=choice?.id??-1
      if(active!==id){
        if(active!==-1)highlights[active].visible=false
        active=id
        if(id!==-1)highlights[id].visible=true
      }
      dir=choice?.reverse?-1:1
      for(const m of beams)m.visible=id!==-1
    },
    update(time,reduce){
      if(active<0)return
      const c=curves[active]
      for(const [i,m] of beams.entries()){
        const f=(i/4+(reduce?.08:time*.31))%1
        const u=.5+dir*(f-.5)*.646
        const t=c.getTangentAt(u)
        m.position.copy(c.getPointAt(u));m.rotation.y=Math.atan2(-t.z*dir,t.x*dir)
        m.scale.setScalar(.84+.38*Math.sin(f*PI))
      }
    }
  }
}
