import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {routePath,lens,cameraFor,scale} from '../src/ride.js'
import {Journey,towns,tracks,neighbors} from '../src/railway.js'
import {SecondSwitch,SmileSwitch} from '../src/gesture.js'
const xyz=(x,z)=>new T.Vector3(x,0,z)
const curves=tracks.map(([a,b,x,z,x1,z1])=>new T.CubicBezierCurve3(xyz(towns[a].x,towns[a].z),xyz(x,z),xyz(x1,z1),xyz(towns[b].x,towns[b].z)))
test('free ride can visit all seven towns, including detours and origin, with no time limit',()=>{
  const j=new Journey(0,'lago',true)
  for(const to of ['flor','valle','pico','sol','torre','paso','lago']){
    j.scan(100000,2)
    assert.equal(j.phase,'choose')
    assert.ok(j.choose(to));j.arrive()
  }
  assert.equal(j.visited.size,7)
  assert.equal(j.phase,'choose')
  assert.equal(j.pending.length,0)
})
test('all 20 directions stay on the rails and cars remain coupled through turnouts',()=>{
  let num=0,maxError=0
  for(const a of Object.keys(towns))for(const s of neighbors(a)){
    const path=routePath(curves,s)
    const start=path.position(0).point,end=path.position(path.length).point
    assert.ok(start.distanceTo(xyz(towns[a].x,towns[a].z))<1e-6)
    assert.ok(end.distanceTo(xyz(towns[s.to].x,towns[s.to].z))<1e-6)
    for(let i=0;i<=100;i++){
      const d=i/100*path.length
      const rear=path.rear(d),front=path.position(d)
      assert.ok(rear.t>=0&&rear.t<=1&&front.t>=0&&front.t<=1)
      maxError=Math.max(maxError,Math.abs(rear.point.distanceTo(front.point)-3.035*scale))
      for(const type of ['bridge','cab','tracking','chase','soar','ridge']){
        for(const aspect of [.46,1.78]){
          const {eye,aim,fov}=lens(type,path,i/100,aspect)
          assert.ok([eye.x,eye.y,eye.z,aim.x,aim.y,aim.z,fov].every(Number.isFinite))
          assert.ok(eye.y>.6&&eye.distanceTo(aim)>1)
        }
      }
    }
    num++
  }
  assert.equal(num,20)
  assert.ok(maxError<.026,'Max coupler error '+maxError)
})
test('fixed map respects reduced motion even when the saved view is a camera on the train',()=>{
  for(const mode of ['cinema','cab','tracking','soar','map'])assert.equal(cameraFor(mode,{number:3,id:9},true),'map')
})
test('optional second expression requires a stable release, rejects dropouts and never repeats',()=>{
  const a=new SecondSwitch()
  let t=1
  const accept=vals=>vals.map(x=>a.input(x,t+=100)).filter(Boolean).length
  const high=Array(14).fill(.8),quiet=Array(6).fill(.05)
  assert.equal(accept(high),0)
  assert.equal(accept([...quiet,.88,.89,null,...high]),0)
  assert.equal(accept([...quiet,...high,...high]),1)
  assert.equal(accept([...quiet,...high]),1)
})
test('blink assist costs no extra selection and does not block the primary gesture',()=>{
  const a=new SmileSwitch()
  let time=100
  for(const [count,value] of [[17,.1],[10,.91],[6,.04]])for(let i=0;i<count;i++)a.input(value,time+=100)
  assert.ok(a.blink(time))
  assert.ok(!a.blink(time+200))
  assert.ok(a.frozenAt(time+450))
  assert.equal(a.frozenAt(time+500),false)
  assert.equal(a.blinkCount,1)
  a.invalidate()
  assert.equal(a.blink(time+2200),false)
})
