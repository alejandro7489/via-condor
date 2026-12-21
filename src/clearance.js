// A conservative height field of the handmade scenery. It is sampled while
// laying out a dolly path, never with a per-frame raycast of the entire valley.
import {mix,clamp,v} from './paint.js'
const pitch=5,lim=30,n=2*lim*pitch
const cell=x=>Math.floor((x+lim)*pitch)
export function survey(scene){
  const field=new Float32Array(n*n)
  scene.updateMatrixWorld(true)
  scene.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.userData.noCollision)return
    const pos=o.geometry.attributes.position
    const p=v()
    const stride=pos.count
    for(let i=0;i<stride;i+=3){
      let left=n,right=-1,top=n,bottom=-1,h=0
      for(let j=0;j<3;j++){
        p.fromBufferAttribute(pos,i+j).applyMatrix4(o.matrixWorld)
        const x=cell(p.x),z=cell(p.z)
        left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,z);bottom=Math.max(bottom,z)
        h=Math.max(h,p.y)
      }
      if(h<.355||right<0||left>=n||top>=n||bottom<0)continue
      for(let z=Math.max(0,top);z<=Math.min(n-1,bottom);z++){
        for(let x=Math.max(0,left);x<=Math.min(n-1,right);x++){
          const k=z*n+x
          field[k]=Math.max(h,field[k])
        }
      }
    }
  })
  function required(eye,train,dir){
    let height=eye.y
    for(let i=0;i<5;i++){
      const x=train.x+dir.x*(i-2)*.55,z=train.z+dir.z*(i-2)*.55
      for(let j=6;j<=32;j++){
        const u=j/32
        const sx=cell(mix(x,eye.x,u)),sz=cell(mix(z,eye.z,u))
        if(sx<0||sx>=n||sz<0||sz>=n)continue
        const h=field[sx+n*sz]
        if(h>.4)height=Math.max(height,.68+(h-.68+.25)/u)
      }
    }
    return height
  }
  return required
}
export function planLift(lens,shot,path,aspect,need){
  if(shot==='cab'||shot==='soar'||shot==='map')return ()=>0
  const samples=64
  const heights=[]
  for(let i=0;i<=samples;i++){
    const u=i/samples,{eye}=lens(shot,path,u,aspect)
    const pt=path.position(u*path.length)
    const height=need(eye,pt.point,pt.tangent)
    heights.push(clamp(height-eye.y,0,6.9))
  }
  // Start lifting before an obstacle, and return gently to track level.
  const rounded=heights.map((_,i)=>heights.reduce((m,h,j)=>Math.max(m,h*Math.exp(-Math.pow((i-j)/7.4,2))),0))
  return u=>{
    const t=clamp(u)*samples,j=Math.floor(t)
    return mix(rounded[j],rounded[Math.min(samples,j+1)],t-j)
  }
}
