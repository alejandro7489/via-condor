// Use the vendor's schema, including its enum, instead of a second face model.
import {presage,decodeMetrics} from '@smartspectra/node-sdk/messages'
const HAPPY=presage.smartspectra.ExpressionType.HAPPY
export function expressionReader(){
  let seen=-Infinity
  return (packet,frameTime,blink,second)=>{
    const face=decodeMetrics(packet).face
    const b=face?.blinking?.at(-1)
    if(b?.stable&&blink)blink(b.detected===true,Number(b.timestamp)||Number(frameTime))
    const x=face?.expression?.at(-1)
    if(!x)return undefined
    const t=Number(x.timestamp)||Number(frameTime)
    if(!Number.isFinite(t) || t<=seen)return undefined
    seen=t
    if(!x.stable)return null
    if(second){
      const other=x.scores?.find(s=>s.type===presage.smartspectra.ExpressionType.SURPRISE)?.confidence
      second(Number.isFinite(other)&&other>=0&&other<=100?other/100:null)
    }
    const confidence=x.scores?.find(s=>s.type===HAPPY)?.confidence
    // SmartSpectra 3.5 ExpressionScore.confidence is a percentage in [0, 100].
    return Number.isFinite(confidence)&&confidence>=0&&confidence<=100?confidence/100:null
  }
}
export const settings=(apiKey, sdk,eyes=false)=>({
  apiKey, enableTelemetry:false, requestedMetrics:eyes?[sdk.MetricType.EXPRESSIONS,sdk.MetricType.BLINKING]:[sdk.MetricType.EXPRESSIONS]
})
