import {chromium} from 'playwright-core'

// A fresh, isolated browser. No webcam, credentials or personal profile.
export async function launch(){
  const args=['--disable-background-networking']
  if(process.env.VIA_SOFTWARE==='1')args.push('--enable-unsafe-swiftshader','--use-angle=swiftshader')
  else if(process.platform==='win32')args.push('--enable-gpu','--use-angle=d3d11')
  return chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined,headless:true,args})
}
