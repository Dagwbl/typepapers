// Color themes. Each has a light and a dark version, picked by the light, dark or system choice.
// The page has one focus: the caret is strongest, then the sentence being typed (typed, next),
// then typed sentences (typed-past), and the text still ahead (ahead) is the softest.
// tests/palettes.test.mjs checks that every text color stays readable on its backgrounds.
// Every theme has the structure of Zotero's window: the page behind the text is the clearest surface,
// the bars and side panels frame it, and a strip (now) marks the current sentence. bg and paper are for
// dialogs, and well is for fields inside a side panel.
const NAMES=['bg','paper','ink','soft','ahead','muted','line','tint','accent','fill','typed','typed-past','red','bad','next','page','bar','side','now','well']
const set=text=>Object.fromEntries(text.trim().split(/\s+/).map((c,i)=>[NAMES[i],c]))
export const PALETTES=[
  // Zotero's own surfaces and text (scss/themes in zotero/zotero), the default. Its blue is a little
  // deeper here, because #4072e5 is too light for small text on Zotero's grays.
  {id:'zotero',name:'Zotero',
    light:set('#f2f2f2 #ffffff #262626 #666666 #7a7a7a #808080 #dadada #e6e6e6 #3b63bd #3e68c6 #287346 #52746a #b81d29 #fce8ea #4c4c4c #ffffff #f9f9f9 #f2f2f2 #f2f2f2 #e4e4e4'),
    dark: set('#1e1e1e #272727 #e8e8e8 #b0b0b0 #8a8a8a #8f8f8f #404040 #3c3c3c #8fb0f5 #3f6bd1 #7fc79b #7d9c89 #ff8a90 #40191c #c2c2c2 #1e1e1e #272727 #303030 #2b2b2b #1e1e1e')},
  {id:'slate',name:'Slate', // blue-gray
    light:set('#f5f6f8 #ffffff #20262e #5b6572 #777f8a #76808d #d8dde4 #dde5ee #3f5d80 #456487 #2c7361 #52796d #b23a48 #fae4e6 #474c53 #ffffff #f7f9fb #eef1f5 #eef2f6 #dfe4ea'),
    dark: set('#16191e #1f2329 #e4e7eb #a5adb8 #808690 #8b94a1 #3a414b #354253 #9db7d6 #46658a #84c4ae #79988e #f0929b #4a2c31 #bcbfc3 #16191e #1f2329 #282d35 #252a31 #16191e')},
  {id:'graphite',name:'Graphite', // neutral grays, with color only for what was typed
    light:set('#f6f6f6 #ffffff #222222 #626262 #7f7f7f #7a7a7a #d8d8d8 #e0e0e0 #3d3d3d #444444 #2f7060 #56776e #ad3b44 #f8e4e5 #4b4b4b #ffffff #f8f8f8 #efefef #f1f1f1 #e1e1e1'),
    dark: set('#181818 #212121 #e6e6e6 #ababab #848484 #8e8e8e #3e3e3e #3d3d3d #d2d2d2 #5a5a5a #86c1ae #7c958d #ec9299 #482d2f #bdbdbd #181818 #212121 #2a2a2a #272727 #181818')},
  {id:'ivory',name:'Ivory', // warm paper for long reading
    light:set('#f6f3ea #fdfbf5 #2e2a22 #675f4e #837c6e #7b7262 #ddd3bd #e7dbbf #73562a #7a5c2f #3a6d55 #5c7565 #a83f35 #f5e0d8 #4d4941 #fdfaf1 #f8f3e6 #f2ebda #f3ecda #e6dcc5'),
    dark: set('#1c1a16 #26231d #e8e2d5 #b2a996 #8d8676 #978e7c #463f33 #4a3f2a #d6b987 #7d6237 #93bf9f #859686 #e99a8c #4b2f28 #c4bfb4 #1c1a16 #26231d #302c25 #2c2821 #1c1a16')},
  {id:'sage',name:'Sage', // gray-green; typed text turns teal so it differs from the accent
    light:set('#f3f6f3 #fdfefd #222a25 #5a675e #778179 #717e74 #d2dcd4 #d8e4da #456650 #4a6c56 #246f7c #51767c #af3d47 #f8e4e4 #444c47 #fdfefd #f5f9f5 #eaf0eb #ecf2ed #dae3db'),
    dark: set('#161a17 #1f2521 #e2e8e3 #a4b0a7 #7f8982 #8a968d #3b453e #374a3d #a3c6ae #4c6e58 #82bfcb #7a979b #ec9499 #482d2f #bbc1bc #161a17 #1f2521 #29302b #252c27 #161a17')},
  {id:'plum',name:'Plum', // muted purple
    light:set('#f7f5f7 #fffefe #2a242a #6a5f69 #847c84 #807480 #dfd5dd #e8dae5 #72506c #785672 #2c7361 #52786c #b03a45 #fae4e5 #4e494e #fffeff #faf6f9 #f3edf2 #f4eef3 #e7dde5'),
    dark: set('#1a171a #242024 #e9e4e8 #b1a7b0 #8a828a #968b95 #453d44 #4b3b49 #d0aeca #775871 #86c4af #7b968e #ef949a #4b2c31 #c1bcc0 #1a171a #242024 #2e292e #2a252a #1a171a')}
]
export const paletteOf=id=>PALETTES.find(p=>p.id===id)||PALETTES[0]
export function paletteVariables(id){
  const {light,dark}=paletteOf(id)
  return Object.fromEntries(NAMES.map(n=>['--'+n,`light-dark(${light[n]},${dark[n]})`]))
}
