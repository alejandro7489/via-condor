import { expressionReader, settings } from './signal.mjs'
import { createRequire } from 'node:module'
const require=createRequire(import.meta.url)
export function makeSession(send, key, sdk=require('@smartspectra/node-sdk'),eyes=false,alt=false){
  if(!key)throw new Error('Missing key')
  const read=expressionReader()
  let closed=false, started=false, lastValidation=null,blink=false,lastBlinkTimestamp=-Infinity
  const engine=new sdk.SmartSpectraSDK(settings(key,sdk,eyes))
  const emit=msg=>{if(!closed) send(msg)}
  const errors={2:'key',3:'config',4:'limit',5:'network',6:'network',7:'device',13:'permission',14:'slow'}
  engine.on('error',code=>emit({error:errors[code]||'sensor'}))
  engine.on('validationStatus',code=>{
    if(lastValidation===code||closed)return
    lastValidation=code
    emit({validation:code})
  })
  engine.on('metrics',(buf,t)=>{
    if(closed)return
    try{
      let extra=null
      const score=read(buf,t,eyes?(active,stamp)=>{
        if(stamp<=lastBlinkTimestamp)return
        lastBlinkTimestamp=stamp
        if(active&&!blink)emit({blink:true})
        blink=active
      }:null,alt?(value)=>{extra=value}:null)
      if(score!==undefined)emit(alt?{score,extra}:{score})
    }catch{emit({error:'decode'})}
  })
  return {
    start(){
      if(closed||started)throw new Error('One capture per explicit consent')
      started=true
      engine.useCamera(sdk.CameraSelection.default,{width:640,height:480})
      try{engine.start()}catch(e){emit({error:errors[e?.code]||'sensor'})}
    },
    async stop(){
      if(closed)return
      closed=true
      try{if(started)await engine.stopAsync()}finally{await engine.destroy()}
    }
  }
}
