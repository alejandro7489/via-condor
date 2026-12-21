import {v,clamp,ease,mix,PI} from './paint.js'
import {tracks,neighbors} from './railway.js'

export const cameras=[
  ['Cine','Cinema'],['Maquinista','Driver'],['Seguimiento','Follow'],
  ['Cóndor','Condor'],['Mapa','Map']
]
export const viewModes=['cinema','cab','tracking','soar','map']
export const scale=.773
const facing=(c,dir,end)=>c.getTangentAt((dir===1)===end?1:0).multiplyScalar(dir)
// All positions are measured in railway length, not in Bézier parameter space.
// Use a connected arrival track behind the engine at departure. A car can
// straddle a turnout without following the tangent out into a village.
export function routePath(curves,selection,previous=null){
  const {id,reverse}=selection
  const dir=reverse?-1:1,curve=curves[id],length=curve.getLength()
  const origin=tracks[id][reverse?1:0]
  const forward=facing(curve,dir,false)
  const candidates=neighbors(origin).filter(x=>x.id!==id).map(q=>{
    const c=curves[q.id],d=q.reverse?1:-1
    const dot=forward.dot(facing(c,d,true))
    return {id:q.id,curve:c,dir:d,score:dot+(previous===q.id&&dot>.04?.31:0)}
  })
  const incoming=candidates.sort((a,b)=>b.score-a.score)[0]
  function position(at){
    const prev=at<0
    const c=prev?incoming.curve:curve,d=prev?incoming.dir:dir
    const u=clamp(prev?1+at/c.getLength():at/length)
    const t=d===1?u:1-u
    return {c,t,d,point:c.getPointAt(t),tangent:c.getTangentAt(t).multiplyScalar(d)}
  }
  function rear(at,size=scale){
    const front=position(at).point, distance=3.035*size
    let delta=distance
    let q=position(at-delta)
    if(front.distanceToSquared(q.point)<distance*distance*.98){
      let lo=delta,hi=2.45*delta
      for(let i=0;i<9;i++){
        delta=(lo+hi)*.5
        q=position(at-delta)
        if(q.point.distanceToSquared(front)<distance*distance)lo=delta
        else hi=delta
      }
    }
    return q
  }
  return {id,length,dir,curve,origin,to:selection.to,incoming,position,rear}
}
export function cameraFor(mode,ride,reduced=false){
  if(!ride||reduced||mode==='map')return 'map'
  if(mode!=='cinema')return mode
  // One unbroken shot per leg. Use the open side of the bridge on the first run.
  if(ride.id===0)return 'bridge'
  if(ride.number===1)return 'cab'
  if(ride.number===2)return 'chase'
  if(ride.id===3)return 'ridge'
  if(ride.id===6||ride.id===7)return ride.number%2?'cab':'tracking'
  return ['soar','cab','tracking','chase'][ride.number%4]
}
export function lens(type,path,u,aspect){
  const s=path.position(u*path.length)
  const {point:p,tangent:t}=s
  const side=v(t.z,0,-t.x)
  const mid=path.position(path.length*.5)
  const outward=mid.point.dot(v(mid.tangent.z,0,-mid.tangent.x))<0?-1:1
  const phase=ease(u),arc=Math.sin(u*PI)
  const narrow=aspect<.88
  const z=narrow?1.38:1
  let eye=v(),aim=v(),fov=40,roll=0,fog=.025
  const at=(forward,right,height)=>p.clone().addScaledVector(t,forward).addScaledVector(side,right).add(v(0,height,0))
  switch(type){
    case 'cab':{
      // View over the left side of the smokebox. The real brass handrails and
      // chimney are in the foreground and the lens turns with the engine.
      const d=path.position(clamp(u+1.5/path.length)*path.length).tangent
      const ahead=t.clone().lerp(d,.41).normalize()
      eye=at(-.168,-.546,1.635+.006*Math.sin(u*path.length*8))
      aim=eye.clone().addScaledVector(ahead,4.8).addScaledVector(side,narrow?-.62:-.21)
      aim.y=1.14+.06*arc
      fov=narrow?74:61
      fog=.026
      break
    }
    case 'bridge':{
      const targetX=mix(3.2,-3.2,path.dir===1?phase:1-phase)
      eye.set(targetX-4.18*path.dir,2.76-1.845*arc+phase*.421,6.25+z*(6.72-.996*arc))
      aim.copy(p);aim.x+=.53*path.dir;aim.y=.685+arc*.36
      fov=(narrow?56.5:39)+5*arc
      fog=.022
      break
    }
    case 'ridge':{
      eye.set(p.x*.84+path.dir*(4.57-6.2*phase),3.71-arc*2.31,p.z+(5.15+arc*.4)*z)
      aim.set(p.x-.36*path.dir,1.13,p.z)
      fov=narrow?58:43
      break
    }
    case 'tracking':{
      const shift=3.34-6.7*phase, sideSign=path.id===0?path.dir:outward
      const reach=(5.86+.82*arc)*z
      const lift=(path.id===0?1.4:3.35)+1.17*(1-arc)
      eye=at(shift,reach*sideSign,lift)
      aim=at(-.47,0,.649)
      fov=narrow?59:42
      break
    }
    case 'chase':{
      eye=at(-5.67*z,-1.42+.72*arc,3.96-1.175*arc)
      aim=at(1.33,0,1.024)
      fov=narrow?57:43
      break
    }
    default:{
      const a=(path.id*1.97+path.dir*.73*phase)
      const r=9.45*z
      aim.set(p.x*.91,.278,p.z*.91)
      eye.set(aim.x+r*Math.sin(a),9.15-2.55*arc,aim.z+r*Math.cos(a))
      fov=narrow?59:44
      roll=.034*Math.sin(phase*PI*2)
      fog=.0144
    }
  }
  if(aspect>2.18)fov*=.93
  return {eye,aim,fov,roll,fog}
}
