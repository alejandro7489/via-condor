import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {SmileSwitch,SecondSwitch} from '../src/gesture.js'
import {Journey} from '../src/railway.js'
const req=createRequire(new URL('../controller/package.json',import.meta.url))
let available=true
try{req.resolve('@smartspectra/node-sdk')}catch{available=false}
test('fixture data through vendor codecs and both switches, never a camera',{skip:!available},async()=>{
  const {Metrics,presage}=req('@smartspectra/node-sdk/messages')
  const native=req('@smartspectra/node-sdk')
  const {makeSession}=await import('../controller/session.mjs')
  const {ExpressionType}=presage.smartspectra
  let time=0,started=0,stopped=0
  const cb={},log=[],commands=[]
  const a=new SmileSwitch(),b=new SecondSwitch()
  const journey=new Journey()
  class SensorStub {
    constructor(options){
      assert.equal(options.enableTelemetry,false)
      assert.deepEqual(options.requestedMetrics,[native.MetricType.EXPRESSIONS,native.MetricType.BLINKING])
    }
    on(k,f){cb[k]=f}
    useCamera(){}
    start(){started++}
    stopAsync(){stopped++}
    destroy(){}
  }
  const session=makeSession(event=>{
    if(event.blink){if(a.blink(time))log.push('blink');return}
    if('validation' in event){log.push(event.validation);return}
    if(b.input(event.extra,time)&&a.valid){
      journey.index=(journey.index+1)%journey.options.length
      commands.push('cycle')
    }
    const intent=a.input(event.score,time)
    if(intent==='press'){
      journey.choose()
      commands.push('go')
    }
  },'mock',{...native,SmartSpectraSDK:SensorStub},true,true)
  assert.equal(started,0)
  session.start()
  function frames(ms,happy=4,other=1,blink=false,stable=true){
    for(let i=0;i<ms;i+=50){
      time+=50
      const timestamp=time*1000
      const payload=Metrics.encode({face:{
        blinking:[{timestamp,detected:blink,stable}],
        expression:[{stable,timestamp,scores:[
          {type:ExpressionType.HAPPY,confidence:happy},
          {type:ExpressionType.SURPRISE,confidence:other},
          {type:ExpressionType.NEUTRAL,confidence:100-happy-other}
        ]}]}}).finish()
      cb.metrics(payload,timestamp)
    }
  }
  cb.validationStatus(0,1,'ignored')
  frames(1700);frames(900,90);frames(800)
  assert.equal(a.phase,'live')
  frames(180,4,1,true);frames(500)
  assert.deepEqual(log,[0,'blink'])
  frames(1300,4,90)
  assert.equal(journey.pick.to,'torre')
  frames(400,90,2,false,false);frames(900,90)
  assert.deepEqual(commands,['cycle'])
  frames(600);frames(1100,90)
  assert.equal(journey.selected.to,'torre')
  assert.deepEqual(commands,['cycle','go'])
  await session.stop();await session.stop()
  assert.equal(started,1);assert.equal(stopped,1)
})
test('alternate scores are not forwarded when the user did not opt in',{skip:!available},async()=>{
  const {makeSession}=await import('../controller/session.mjs')
  const native=req('@smartspectra/node-sdk')
  const {Metrics,presage}=req('@smartspectra/node-sdk/messages')
  const cb={},data=[]
  class Silent {
    on(k,f){cb[k]=f}
    destroy(){}
  }
  const s=makeSession(m=>data.push(m),'dummy',{...native,SmartSpectraSDK:Silent},false,false)
  const packet=Metrics.encode({face:{
    expression:[{timestamp:1,stable:true,scores:[{type:presage.smartspectra.ExpressionType.HAPPY,confidence:33},{type:presage.smartspectra.ExpressionType.SURPRISE,confidence:55}]}],
    blinking:[{timestamp:1,stable:true,detected:true}]
  }}).finish()
  cb.metrics(packet,1)
  assert.deepEqual(data,[{score:.33}])
  await s.stop()
})
