// Color themes. Each has a light and a dark version, picked by the light, dark or system choice.
// tests/palettes.test.mjs checks that every text color stays readable on its backgrounds.
const NAMES=['bg','paper','ink','soft','ahead','muted','line','tint','accent','fill','typed','typed-past','red','bad']
const set=text=>Object.fromEntries(text.trim().split(/\s+/).map((c,i)=>[NAMES[i],c]))
export const PALETTES=[
  {id:'slate',name:'Slate', // blue-gray, the default
    light:set('#f5f6f8 #ffffff #20262e #5d6774 #636c78 #808a97 #e2e5ea #e8edf3 #3f5d80 #456487 #2c7361 #50776b #b23a48 #fae4e6'),
    dark: set('#16191e #1f2329 #e4e7eb #a5adb8 #a0a8b3 #7b8491 #323841 #2b3440 #9db7d6 #46658a #84c4ae #86a89d #f0929b #4a2c31')},
  {id:'graphite',name:'Graphite', // neutral grays, with color only for what was typed
    light:set('#f6f6f6 #ffffff #222222 #626262 #686868 #878787 #e3e3e3 #ececec #3d3d3d #444444 #2f7060 #54756c #ad3b44 #f8e4e5'),
    dark: set('#181818 #212121 #e6e6e6 #ababab #a5a5a5 #808080 #373737 #333333 #d2d2d2 #5a5a5a #86c1ae #8aa79e #ec9299 #482d2f')},
  {id:'ivory',name:'Ivory', // warm paper for long reading
    light:set('#f6f3ea #fdfbf5 #2e2a22 #696150 #6b6454 #877e6b #e4decf #ece5d3 #73562a #7a5c2f #3a6d55 #577161 #a83f35 #f5e0d8'),
    dark: set('#1c1a16 #26231d #e8e2d5 #b2a996 #aca390 #857d6d #3d382e #3a3325 #d6b987 #7d6237 #93bf9f #93a694 #e99a8c #4b2f28')},
  {id:'sage',name:'Sage', // gray-green; typed text turns teal so it differs from the accent
    light:set('#f3f6f3 #fdfefd #222a25 #5a675e #616c64 #7e8a81 #dde4de #e3ebe4 #456650 #4a6c56 #246f7c #4d7379 #af3d47 #f8e4e4'),
    dark: set('#161a17 #1f2521 #e2e8e3 #a4b0a7 #9faaa2 #7a867d #323a34 #2c3830 #a3c6ae #4c6e58 #82bfcb #86a6ab #ec9499 #482d2f')},
  {id:'plum',name:'Plum', // muted purple
    light:set('#f7f5f7 #fffefe #2a242a #6a5f69 #6d636c #8b818a #e7e1e6 #f0e8ee #72506c #785672 #2c7361 #50776b #b03a45 #fae4e5'),
    dark: set('#1a171a #242024 #e9e4e8 #b1a7b0 #aba1aa #867c85 #3b353a #3b303a #d0aeca #775871 #86c4af #89a99f #ef949a #4b2c31')}
]
export const paletteOf=id=>PALETTES.find(p=>p.id===id)||PALETTES[0]
export function paletteVariables(id){
  const {light,dark}=paletteOf(id)
  return Object.fromEntries(NAMES.map(n=>['--'+n,`light-dark(${light[n]},${dark[n]})`]))
}
