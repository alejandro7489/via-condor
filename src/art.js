// All pictograms are original, drawn to the same 24-unit grid. The destinations
// keep their own shape in the dispatch ticket, on the terrain and in the album.
const paths={
  film:'<rect x="2" y="5" width="20" height="15" rx="3"/><path d="M2 10h20M8 5l-3 5m9-5-3 5m9-5-3 5"/><path d="m10.5 13 4 2.25-4 2.25z" fill="currentColor"/>',
  eye:'<path d="M1.5 12q10.5-15 21 0-10.5 15-21 0Z"/><circle cx="12" cy="12" r="3.5"/>',
  map:'<path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zm7-3v15m6-12v15"/>',
  compass:'<circle cx="12" cy="12" r="9.5"/><path d="m17 7-3 7-7 3 3-7z"/>',
  mountains:'<path d="M2 19 9 6l4 8 3-5 6 10H2ZM6.8 10 9 12l1.7-1.7"/><circle cx="17" cy="5" r="2.1"/>',
  skip:'<path d="m4 5 11 7-11 7zm15 0v14"/>',
  start:'<path d="M6 5.4Q6 3.1 8 4.1L20 11q1.6 1 0 2L8 20q-2 1-2-1.5z" fill="currentColor"/>',
  pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  check:'<path d="m4 12 5 5L20 6" stroke-width="2.5"/>',
  next:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  undo:'<path d="m8 4-5 5 5 5M4 9h10a6 6 0 1 1 0 12h-4"/>',
  repeat:'<path d="M4 9A8.4 8.4 0 1 1 4 16m0-12v6h6"/>',
  mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6.5 9 6.6 9-6.6M3 18l6-6m12 6-6-6"/>',
  speaker:'<path d="M3 9h4l6-5v16l-6-5H3zm13-1c2 2 2 6 0 8m3-11c3.8 4 3.8 10 0 14"/>',
  muted:'<path d="M2 9h4l6-5v16l-6-5H2zm14 0 6 6m0-6-6 6"/>',
  tune:'<path d="M3 7h7m5 0h6M3 17h3m5 0h10"/><circle cx="12.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M9.2 9c0-3.5 5.8-3.6 5.8 0 0 2.1-3 2.4-3 4.4m0 3.3v.1"/>',
  camera:'<rect x="2.3" y="6" width="13.4" height="12" rx="3"/><path d="M16 10 22 6v12l-6-4z"/>',
  off:'<path d="M3 3l18 18M3.3 7Q2 7.5 2 9v6q0 3 3 3h8q2 0 2.5-1.6M9.4 6H13q3 0 3 3v3m0-2 6-4v12l-2.7-1.94"/>',
  smile:'<path d="M8 3H5q-2 0-2 2v3m13-5h3q2 0 2 2v3M3 16v3q0 2 2 2h3m8 0h3q2 0 2-2v-3M8 9v1m8-1v1m-8 4q4 5 8 0"/>',
  globe:'<circle cx="12" cy="12" r="9.4"/><ellipse cx="12" cy="12" rx="4.3" ry="9.4"/><path d="M3.1 9h17.8M3.1 15h17.8"/>',
  home:'<path d="M2 11 12 3l10 8M5 9.5v11h5v-6h4v6h5v-11"/>',
  light:'<path d="M9 17c0-3-4-3-4-8a7 7 0 0 1 14 0c0 5-4 5-4 8zM10 21h4"/>',
  rail:'<path d="M9 3 4 21M15 3l5 18M7 6h10M6 11h12M3 17h18"/>',
  flower:'<g fill="currentColor" stroke="none">'+Array.from({length:6},(_,i)=>'<ellipse cx="12" cy="6.2" rx="3.1" ry="4.45" transform="rotate('+i*60+' 12 12)"/>').join('')+'</g><circle cx="12" cy="12" r="2.8" fill="#ffd678" stroke="none"/>',
  peak:'<path d="M1.6 19 10.5 4l4.4 7.4L17.6 8 23 19zM6.5 12.4l3.1-.2 1.2-2.4 2.7 3.1 1.4-1.5"/>',
  wave:'<path d="M2.5 7c4 5 6-5 10 0s6-5 9 0m-19 5c4 5 6-5 10 0s6-5 9 0m-19 5c4 5 6-5 10 0s6-5 9 0"/>',
  sun:'<circle cx="12" cy="12" r="5.2" fill="currentColor" stroke="none"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.55 1.55m10.9 10.9L19 19m0-14-1.55 1.55M5 19l1.55-1.55" stroke-width="2.5"/>',
  tower:'<path d="M6 21V10h12v11M4 21h16M5 10l7-7 7 7zM12 6V1M10 21v-4a2 2 0 0 1 4 0v4M12 13h.1"/>',
  leaf:'<path d="M6 18C-1 7 14 7 20 3c0 15-7 19-14 15zM3 22l11-11"/>',
  diamond:'<path d="M1.6 12 12 1.6 22.4 12 12 22.4z"/><path fill="currentColor" d="m8.3 12 3.7-3.7 3.7 3.7-3.7 3.7z"/>',
  star:'<path d="m12 2 3 6.7 7.4.9-5.55 5 .95 7.4-5.8-3.8L5.8 22l1.3-7.4-5.5-5 7-.9z" fill="currentColor" stroke="none"/>',
  fast:'<path d="m5 5 7 7-7 7m8-14 7 7-7 7"/>',
  slow:'<path d="M3 12a9 9 0 1 1 18 0 9 9 0 1 1-18 0zm9-6v6l3.5 3.5"/>',
  download:'<path d="M12 2v13m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  train:'<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M12 4v6m-3 4h.1m5.8 0h.1M9 18l-4 4m10-4 4 4"/>',
  heart:'<path d="M12 20C2 13 1.8 9.1 3 6.8c1.9-3.8 6.6-3.5 9 .5 2.4-4 7.1-4.3 9-.5C22.2 9.1 22 13 12 20z"/>',
  shield:'<path d="m12 2 8 3v6q0 6-8 11-8-5-8-11V5zM8 11l3 3 5-5"/>'
}
export const icon=(key,cls='')=>'<svg class="ico '+cls+'" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.87" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[key]+'</svg>'
export const wings='<svg viewBox="0 0 86 36" class="wings" fill="currentColor" aria-hidden="true"><path d="M1 2h22l15 10 5-6 5 6L63 2h22l-6 6H65L50 19l-7 11-7-11L21 8H7zm10 9h10l14 11-16-5zm64 0H65L51 22l16-5zM32 24l7 2 4 7 4-7 7-2-11 12z"/><path fill="#cc5b35" d="m43 11 4 5-4 6-4-6z"/></svg>'
export const ornament='<svg class="sol" viewBox="0 0 142 73" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">'+Array.from({length:17},(_,i)=>'<path transform="rotate('+((i-8)*10+' 71 61')+')" d="M71 33V'+(i%2?20:12)+'"/>').join('')+'<path d="M50 61a21 21 0 0 1 42 0M6 61h130M32 68h78"/><path fill="currentColor" stroke="none" d="M55 61a16 16 0 0 1 32 0z"/></svg>'
export const weave='<svg class="weave" width="62" height="16" viewBox="0 0 62 16" aria-hidden="true" fill="currentColor"><path d="M0 8h13v1H0zm49 0h13v1H49zM23 8l8-8 8 8-8 8zm4 0 4 4 4-4-4-4zm-12 0 4-4 4 4-4 4zm24 0 4-4 4 4-4 4z" fill-rule="evenodd"/></svg>'
const prints=[
  '<path d="M24 60c15-6 22-6 41 0M44 57V34m0 19Q30 52 30 43q14 0 14 10m0 1q14-9 16-13-13-2-16 13"/><circle cx="44" cy="30" r="5"/><path d="M39 28c-10-7 5-15 5-4 0-11 15-3 5 4 12-5 11 10 0 5 7 11-11 11-6 1-6 10-16-4-5-4z"/>',
  '<path d="M15 55l17-21 7 8 11-15 23 28zM26 42l5 2 4-6m7 1 7 3 6-6M20 60h50"/><circle cx="31" cy="24" r="6"/>',
  '<path d="M26 58q8-6 8-20c0-16 22-16 22 0q0 14 8 20zM31 53h28M45 26v-6m-3 0h6m-19 9-7-5m39 5 7-5M27 37h-7m43 0h7m-29 22q4 9 8 0"/>',
  '<path d="M16 30h58M17 35h56M18 53V35m54 18V35M18 51q8-23 17 0 10-23 19 0 9-23 18 0M19 56q7 6 13 0 7-6 13 0 8 6 15 0 6-6 13 0M23 62q6 4 12 0 5-4 11 0 6 4 12 0 4-4 10 0"/>',
  '<path d="M18 51h54M22 57h46M29 63h32M31 51a14 14 0 0 1 28 0M45 31v-8m17 23 7-2m-13-9 4-6m-26 6-4-6m-3 17-7-2m44-5 5-4m-46 0 5 4"/>'
]
export function stamp(i){
  const inks=['#be4832','#227768','#2f5978','#a35527','#573f75']
  return '<span class="stamp" style="--ink:'+inks[i]+'"><svg viewBox="0 0 90 90" stroke="currentColor" fill="none" aria-hidden="true" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><circle cx="45" cy="45" r="41"/><circle cx="45" cy="45" r="37" stroke-dasharray="1 3"/>'+prints[i]+'<path d="M29 70h32"/></svg><b>0'+(i+1)+'</b></span>'
}
