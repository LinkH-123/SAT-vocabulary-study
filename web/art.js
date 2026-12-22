const paths={
 study:'M5 4h14M7 1h10M3 8h18v13H3z M10 12l5 3-5 3z',
 home:'M3 5l5-2 8 3 5-2v15l-5 2-8-3-5 2zM8 3v15m8-12v15',
 library:'M4 4v16M9 4v16M13 5l4-1 4 15-4 1z',
 chart:'M4 20v-7M10 20V8M16 20V4M22 20H2',
 plus:'M5 12h14M12 5v14',close:'M6 6l12 12M6 18L18 6',
 search:'M20.5 20.5 16 16M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
 stack:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
 down:'M6 9l6 6 6-6',up:'M6 15l6-6 6 6',
 shuffle:'M3 6h2c7 0 7 12 14 12h2m-3-3 3 3-3 3M3 18h2c1.6 0 3.2-1.2 4.1-2.6M15 8.3C16 6.9 17.5 6 19 6h2m-3-3 3 3-3 3',
 bookmark:'M7 3h10a2 2 0 0 1 2 2v16l-7-4-7 4V5a2 2 0 0 1 2-2z',
 volume:'M3 9h4l5-4v14l-5-4H3ZM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14',
 sliders:'M3 6h4m4 0h10M3 17h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 expand:'M8 3H4a1 1 0 0 0-1 1v4M16 3h4a1 1 0 0 1 1 1v4M8 21H4a1 1 0 0 1-1-1v-4M16 21h4a1 1 0 0 0 1-1v-4',
 shrink:'M3 8h5V3m8 0v5h5M3 16h5v5m8 0v-5h5',
 sun:'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
 moon:'M20.7 14A9 9 0 0 1 10 3.3 9 9 0 1 0 20.7 14Z',
 check:'M4 12l5 5L20 6',pencil:'M4 16l12-12 4 4L8 20l-5 1zM14 6l4 4',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-4h-1m1-4h.01',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
 type:'M5 7V4h14v3m-7-3v16m-4 0h8',
 choice:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
 flip:'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM12 2v3m0 4v2m0 3v1m0 4v3',
 blank:'M2 6h20M2 12h6m8 0h6M2 18h20',
 match:'M3 4h6v6H3zm12 0h6v6h-6zM3 15h6v5H3zm12 0h6v5h-6z',
 keyboard:'M2 6h20v13H2zM6 10h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M7 15h10',
 spark:'M10 5c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM19 2v6m-3-3h6',
 reset:'M4 11a8 8 0 1 1 2 7M4 4v7h6',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
 target:'M21 12a9 9 0 1 1-9-9M17 12a5 5 0 1 1-5-5M12 12l9-9m-1 1V1m0 3h3',
 calendar:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M8 15h1m5 0h1',
 layers:'M5 4h14M7 1h10M3 8h18v13H3z',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 deck:'M6 4h12a2 2 0 0 1 2 2v14H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM4 17q0-2 2-2h14M9 8h6',
 settings:'M3 6h4m4 0h10M3 17h10m4 0h4M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0'
}
export function ico(name,size=20,fill=false){
 if(name==='fire')return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ff8136" d="M12 1c1 6-8 7-8 13a8 8 0 1 0 16 0c0-3-2-6-4-7 .6 2-1 4-1 4 1-5-1-8-3-10Z"/><path fill="#ffcd55" d="M12 12c0 3-4 4-4 7 0 5 8 4 8 0q0-3-4-7"/></svg>`
 return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]||paths.study}"/></svg>`
}
export function box(n,size=36){
 const color=['','#8a77f4','#629ffa','#43bca8','#f5a650','#e87f9c'][n]
 return `<svg class="boxart" width="${size}" height="${size}" viewBox="0 0 42 42" aria-hidden="true"><path fill="${color}" d="M3 16 8 6Q9 4 12 4h20q3 0 4 3l4 10-1 16-6 4H8q-4 0-4-4Z"/><path fill="#182047" opacity=".18" d="M3 16 8 6Q9 4 12 4h20q3 0 4 3l4 10-1 16-6 4H8q-4 0-4-4Z"/><g stroke="${color}" fill="#fff" stroke-width="1.25"><rect x="10" y="7" width="24" height="17" rx="2"/><rect x="8" y="11" width="25" height="16" rx="2"/><rect x="6" y="15" width="26" height="12" rx="2"/></g><path d="M33 20l6-5 1 15-7 7" fill="${color}" opacity=".66"/><path d="M3 18h8l3 4h10l3-4h8v15q0 4-4 4H7q-4 0-4-4Z" fill="${color}"/><path stroke="white" stroke-width="2.7" stroke-linecap="round" d="M15 29h8"/></svg>`
}
// Layered landscape built for the card. Keep all essential text above its horizon.
function tree(x,y,h,color){
 return `<path transform="translate(${x} ${y}) scale(${h/100})" fill="${color}" d="M-2 0v-14l-21 4 10-11-7 2 12-16-10 4 11-17-8 3 10-17-6 3 7-15-4 2L0-100l7 27-3-1 7 17-6-4 10 17-7-3 11 18-9-4 12 16-8-3 10 13-22-7V0Z"/>`
}
function forest(side,c,r,dist){
 let str='',seed=side*49+r
 for(let i=0;i<r;i++){
 seed=(seed*1664525+1013904223)>>>0
 let x=i/r*dist, height=(.45+seed/4294967296)*(.95-x/dist*.83)
 str+=tree(side?800-x:x,190-(1-x/dist)**2*52,64*height,c)
 }
 return str
}
export const scenery=`<svg class="scenery" viewBox="0 0 800 184" preserveAspectRatio="none" width="800" height="184" aria-hidden="true">
 <defs><linearGradient id="sky" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--fog)" stop-opacity="0"/><stop offset=".62" stop-color="var(--fog)" stop-opacity=".86"/><stop offset="1" stop-color="var(--mist)"/></linearGradient><linearGradient id="pond" x1="0" x2="0" y1="0" y2="1"><stop stop-color="var(--lake)"/><stop offset="1" stop-color="var(--hill)"/></linearGradient></defs>
 <path fill="url(#sky)" d="M0 0H800V184H0Z"/>
 <circle cx="630" cy="78" r="34" fill="var(--sun)"/>
 <path fill="var(--fog)" d="M0 73q13-17 36-11 15-23 36-7 4-11 17-3 23-1 29 14h42l18 6ZM677 50q8-16 24-12 18-25 45-3 16-3 22 9l32 7Z" opacity=".8"/>
 <path fill="var(--mist)" d="M0 84 84 78 118 61 148 76 173 69 226 105 279 83 307 96 327 94 359 111 407 94 442 100 515 76 543 89 582 64 612 82 652 65 674 74 721 44 800 92V184H0"/>
 <path fill="var(--hill)" d="M0 99 63 78 109 100 177 93 196 86 263 113 320 108 361 119 431 112 492 91 515 97 542 91 583 109 615 102 711 70 800 93V184H0"/>
 <path fill="var(--ridge)" d="M0 65 48 83 69 82 109 94 121 92 164 112 227 122 257 116 361 136H0ZM429 137 479 126 521 125 566 111 585 111 661 88 690 89 728 69 750 71 800 47V149Z"/>
 <path d="M0 132Q240 136 480 132H800V184H0" fill="url(#pond)"/>
 <g fill="none" stroke="var(--foam)" stroke-width="1.7" stroke-linecap="round" opacity=".85"><path d="M265 136h95m95 3h97m-218 4h44m80 5h36m-226 8h103m34 6h48m37 9h-99m-30 7h-41M476 155h72m-216-5h-24"/></g>
 <g fill="none" stroke="var(--pine)" stroke-width="1.7" stroke-linecap="round" opacity=".84"><path d="M152 41q6-1 10 4 2-7 10-9M177 56q4-1 7 2 2-5 7-5M124 30q3-1 7 2 2-5 7-6"/></g>
 <path fill="var(--pines)" d="M0 91Q94 108 140 131L255 142 302 149 142 151 0 182ZM800 92 725 105 634 130 556 140 484 144Q589 151 683 152L800 173Z"/>
 ${forest(0,'var(--pines)',64,190)}${forest(1,'var(--pines)',69,210)}
 <path fill="var(--pine)" d="M0 127Q97 159 186 160L262 173 352 184H0ZM800 117 735 140 650 151 626 156 578 159 545 169 463 184H800"/>
 ${tree(12,157,94,'var(--pine)')}${tree(42,166,68,'var(--pine)')}${tree(77,173,53,'var(--pine)')}${tree(93,178,69,'var(--pine)')}${tree(120,181,38,'var(--pine)')}${tree(791,163,108,'var(--pine)')}${tree(759,166,78,'var(--pine)')}${tree(745,184,56,'var(--pine)')}${tree(716,171,57,'var(--pine)')}${tree(667,175,42,'var(--pine)')}
</svg>`

