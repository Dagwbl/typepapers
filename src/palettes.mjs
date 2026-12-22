// Color themes. Each has a light and a dark version, picked by the light, dark or system choice.
// The page has one focus: the caret is strongest, then the sentence being typed (typed, next),
// then typed sentences (typed-past), and the text still ahead (ahead) is the softest.
// tests/palettes.test.mjs checks that every text color stays readable on its backgrounds.
// A theme may also color the parts of the window apart: the page behind the text, the bars, the side panels,
// the strip under the current sentence, and the fields inside a side panel (well). Without them, bg and paper are used.
const PARTS={page:'bg',bar:'paper',side:'paper',now:'paper',well:'bg'}
const NAMES=['bg','paper','ink','soft','ahead','muted','line','tint','accent','fill','typed','typed-past','red','bad','next']
const set=(text,parts)=>{
  const colors=Object.fromEntries(text.trim().split(/\s+/).map((c,i)=>[NAMES[i],c]))
  for(const [part,same] of Object.entries(PARTS))colors[part]=parts?.[part]||colors[same]
  return colors
}
export const PALETTES=[
  // Zotero's own surfaces and text (scss/themes in zotero/zotero), the default. Its blue is a little
  // deeper here, because #4072e5 is too light for small text on Zotero's grays.
  {id:'zotero',name:'Zotero',
    light:set('#f2f2f2 #ffffff #262626 #666666 #7a7a7a #808080 #dadada #e6e6e6 #3b63bd #3e68c6 #287346 #52746a #b81d29 #fce8ea #4c4c4c',
      {page:'#ffffff',bar:'#f9f9f9',side:'#f2f2f2',now:'#f2f2f2',well:'#e4e4e4'}),
    dark: set('#1e1e1e #272727 #e8e8e8 #b0b0b0 #8a8a8a #8f8f8f #404040 #3c3c3c #8fb0f5 #3f6bd1 #7fc79b #7d9c89 #ff8a90 #40191c #c2c2c2',
      {bar:'#272727',side:'#303030',now:'#2b2b2b',well:'#1e1e1e'})},
  {id:'slate',name:'Slate', // blue-gray
    light:set('#f5f6f8 #ffffff #20262e #5d6774 #777f8a #808a97 #e2e5ea #e8edf3 #3f5d80 #456487 #2c7361 #52796d #b23a48 #fae4e6 #474c53'),
    dark: set('#16191e #1f2329 #e4e7eb #a5adb8 #808690 #7b8491 #323841 #2b3440 #9db7d6 #46658a #84c4ae #79988e #f0929b #4a2c31 #bcbfc3')},
  {id:'graphite',name:'Graphite', // neutral grays, with color only for what was typed
    light:set('#f6f6f6 #ffffff #222222 #626262 #7f7f7f #878787 #e3e3e3 #ececec #3d3d3d #444444 #2f7060 #56776e #ad3b44 #f8e4e5 #4b4b4b'),
    dark: set('#181818 #212121 #e6e6e6 #ababab #848484 #808080 #373737 #333333 #d2d2d2 #5a5a5a #86c1ae #7c958d #ec9299 #482d2f #bdbdbd')},
  {id:'ivory',name:'Ivory', // warm paper for long reading
    light:set('#f6f3ea #fdfbf5 #2e2a22 #696150 #837c6e #877e6b #e4decf #ece5d3 #73562a #7a5c2f #3a6d55 #5c7565 #a83f35 #f5e0d8 #4d4941'),
    dark: set('#1c1a16 #26231d #e8e2d5 #b2a996 #8d8676 #857d6d #3d382e #3a3325 #d6b987 #7d6237 #93bf9f #859686 #e99a8c #4b2f28 #c4bfb4')},
  {id:'sage',name:'Sage', // gray-green; typed text turns teal so it differs from the accent
    light:set('#f3f6f3 #fdfefd #222a25 #5a675e #778179 #7e8a81 #dde4de #e3ebe4 #456650 #4a6c56 #246f7c #51767c #af3d47 #f8e4e4 #444c47'),
    dark: set('#161a17 #1f2521 #e2e8e3 #a4b0a7 #7f8982 #7a867d #323a34 #2c3830 #a3c6ae #4c6e58 #82bfcb #7a979b #ec9499 #482d2f #bbc1bc')},
  {id:'plum',name:'Plum', // muted purple
    light:set('#f7f5f7 #fffefe #2a242a #6a5f69 #847c84 #8b818a #e7e1e6 #f0e8ee #72506c #785672 #2c7361 #52786c #b03a45 #fae4e5 #4e494e'),
    dark: set('#1a171a #242024 #e9e4e8 #b1a7b0 #8a828a #867c85 #3b353a #3b303a #d0aeca #775871 #86c4af #7b968e #ef949a #4b2c31 #c1bcc0')}
]
export const paletteOf=id=>PALETTES.find(p=>p.id===id)||PALETTES[0]
export function paletteVariables(id){
  const {light,dark}=paletteOf(id)
  return Object.fromEntries(Object.keys(light).map(n=>['--'+n,`light-dark(${light[n]},${dark[n]})`]))
}
