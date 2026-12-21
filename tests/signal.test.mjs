import test from 'node:test'
import assert from 'node:assert/strict'
import {SmileSwitch} from '../src/gesture.js'
import {createRequire} from 'node:module'
const req=createRequire(new URL('../controller/package.json',import.meta.url))
let hasSdk
try{hasSdk=!!req.resolve('@smartspectra/node-sdk')}catch{hasSdk=false}
function feed(g,values,start=0,step=100){
  return values.map((x,i)=>g.input(x,start+step*i)).filter(Boolean)
}
const repeat=(v,n)=>Array(n).fill(v)
function calibrated(){
  const g=new SmileSwitch()
  const events=feed(g,[...repeat(.08,16),...repeat(.68,7),...repeat(.10,5)])
  assert.deepEqual(events,['smile','release','ready'])
  return g
}
test('one smile produces exactly one edge until a stable release',()=>{
  const g=calibrated()
  assert.deepEqual(feed(g,repeat(.68,40),2800),['press'])
  assert.deepEqual(feed(g,[.1,.14,.1,.1,.1,.68,.72,.68,.70],6800),['press'])
})
test('brief spikes, old times and unstable scores never commit',()=>{
  const g=calibrated()
  assert.deepEqual(feed(g,[.68,.08,.68,.62,null,.65,.70,.72,.64],2800),[])
  assert.equal(g.input(.8,2000),null)
  assert.ok(g.freeze)
  assert.deepEqual(feed(g,[.08,.08,.08,.08,.08],3800),[])
  assert.equal(g.freeze,false)
  assert.ok(!g.check(4900))
  assert.deepEqual(feed(g,repeat(.98,15),5000),[])
})
test('calibration tolerates a small deliberate gesture and refuses a flat signal',()=>{
  const g=new SmileSwitch()
  assert.deepEqual(feed(g,repeat(.31,50)),['smile'])
  assert.deepEqual(feed(g,[...repeat(.48,7),...repeat(.31,5),...repeat(.5,6)],5000),['release','ready','press'])
  assert.equal(g.samples.length,0)
})
test('real SDK binary schema → real decoder → switch with synthetic values, no device opened',{skip:!hasSdk},async()=>{
  const {Metrics,presage}=req('@smartspectra/node-sdk/messages')
  const {expressionReader,settings}=await import('../controller/signal.mjs')
  const sdk=req('@smartspectra/node-sdk')
  const {ExpressionType}=presage.smartspectra
  const read=expressionReader()
  assert.deepEqual(settings('test-only',sdk),{apiKey:'test-only',enableTelemetry:false,requestedMetrics:[sdk.MetricType.EXPRESSIONS]})
  const packet=(timestamp,score,stable=true)=>Metrics.encode({face:{expression:[{
    stable,timestamp,scores:[{type:ExpressionType.NEUTRAL,confidence:100-score},
    {type:ExpressionType.HAPPY,confidence:score}]
  }]}}).finish()
  assert.equal(read(packet(1,68)),.68)
  assert.equal(read(packet(1,50)),undefined)
  assert.equal(read(packet(2,39,false)),null)
  const g=new SmileSwitch()
  const values=[...repeat(6,16),...repeat(86,7),...repeat(6,5),...repeat(86,22)]
  assert.deepEqual(feed(g,values.map((x,i)=>read(packet((i+1)*100000,x)))),['smile','release','ready','press'])
})
test('controller subscribes only once, passes no raw data and releases on stop',{skip:!hasSdk},async()=>{
  const {makeSession}=await import('../controller/session.mjs')
  const {Metrics,presage}=req('@smartspectra/node-sdk/messages')
  const events=[],out=[],cb={}
  class Fake {
    on(k,f){cb[k]=f}
    useCamera(){events.push('select')}
    start(){events.push('start')}
    stopAsync(){events.push('stop')}
    destroy(){events.push('destroy')}
  }
  const s=makeSession(x=>out.push(x),'fake',{SmartSpectraSDK:Fake,CameraSelection:{default:0},MetricType:{EXPRESSIONS:14}})
  assert.deepEqual(events,[])
  s.start()
  assert.throws(()=>s.start())
  const frame=Metrics.encode({face:{expression:[{stable:true,timestamp:200,scores:[
    {type:presage.smartspectra.ExpressionType.HAPPY,confidence:28}]}]}}).finish()
  cb.metrics(frame,1); cb.metrics(frame,1)
  await s.stop();await s.stop()
  cb.error(2,'sensitive message')
  assert.deepEqual(out,[{score:.28}])
  assert.deepEqual(events,['select','start','stop','destroy'])
})
