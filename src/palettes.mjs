// Color themes. Each has a light and a dark version, picked by the light, dark or system choice.
// Text fills in like ink on a page: what is typed or said is black (ink), the rest of the sentence being
// typed is gray (next), and the text still ahead is light gray (ahead). Color is kept for the caret and the
// place you are (accent) and for mistakes (red).
// tests/palettes.test.mjs checks that every text color stays readable on its backgrounds.
// Every theme has the structure of Zotero's window: the page behind the text is the clearest surface,
// the bars and side panels frame it, and a strip (now) marks the current sentence. bg and paper are for
// dialogs, and well is for fields inside a side panel.
const NAMES=['bg','paper','ink','soft','ahead','muted','line','tint','accent','fill','red','bad','next','page','bar','side','now','well']
const set=text=>Object.fromEntries(text.trim().split(/\s+/).map((c,i)=>[NAMES[i],c]))
export const PALETTES=[
  // Zotero's own surfaces and text (scss/themes in zotero/zotero), the default. Its blue is a little
  // deeper here, because #4072e5 is too light for small text on Zotero's grays.
  {id:'zotero',name:'Zotero',
    light:set('#f2f2f2 #ffffff #262626 #666666 #9a9a9a #808080 #dadada #e6e6e6 #3b63bd #3e68c6 #b81d29 #fce8ea #6d6d6d #ffffff #f9f9f9 #f2f2f2 #f2f2f2 #e4e4e4'),
    dark: set('#1e1e1e #272727 #e8e8e8 #b0b0b0 #6d6d6d #8f8f8f #404040 #3c3c3c #8fb0f5 #3f6bd1 #ee9a9f #453336 #939393 #1e1e1e #272727 #303030 #2b2b2b #1e1e1e')},
  {id:'slate',name:'Slate', // blue-gray
    light:set('#f5f6f8 #ffffff #20262e #5b6572 #979a9e #76808d #d8dde4 #dde5ee #3f5d80 #456487 #b23a48 #fae4e6 #686d74 #ffffff #f7f9fb #eef1f5 #eef2f6 #dfe4ea'),
    dark: set('#16191e #1f2329 #e4e7eb #a5adb8 #676a6f #8b94a1 #3a414b #354253 #9db7d6 #46658a #f0929b #4a2c31 #8e9297 #16191e #1f2329 #282d35 #252a31 #16191e')},
  {id:'graphite',name:'Graphite', // neutral grays without a main color
    light:set('#f6f6f6 #ffffff #222222 #626262 #9a9a9a #7a7a7a #d8d8d8 #e0e0e0 #3d3d3d #444444 #ad3b44 #f8e4e5 #6b6b6b #ffffff #f8f8f8 #efefef #f1f1f1 #e1e1e1'),
    dark: set('#181818 #212121 #e6e6e6 #ababab #696969 #8e8e8e #3e3e3e #3d3d3d #d2d2d2 #5a5a5a #ec9299 #482d2f #8f8f8f #181818 #212121 #2a2a2a #272727 #181818')},
  {id:'ivory',name:'Ivory', // warm paper for long reading
    light:set('#f6f3ea #fdfbf5 #2e2a22 #675f4e #9a968e #7b7262 #ddd3bd #e7dbbf #73562a #7a5c2f #a83f35 #f5e0d8 #6e695e #fdfaf1 #f8f3e6 #f2ebda #f3ecda #e6dcc5'),
    dark: set('#1c1a16 #26231d #e8e2d5 #b2a996 #6e6a62 #978e7c #463f33 #4a3f2a #d6b987 #7d6237 #e99a8c #4b2f28 #959086 #1c1a16 #26231d #302c25 #2c2821 #1c1a16')},
  {id:'sage',name:'Sage', // gray-green
    light:set('#f3f6f3 #fdfefd #222a25 #5a675e #969a97 #717e74 #d2dcd4 #d8e4da #456650 #4a6c56 #af3d47 #f8e4e4 #676e69 #fdfefd #f5f9f5 #eaf0eb #ecf2ed #dae3db'),
    dark: set('#161a17 #1f2521 #e2e8e3 #a4b0a7 #666a67 #8a968d #3b453e #374a3d #a3c6ae #4c6e58 #ec9499 #482d2f #8e948f #161a17 #1f2521 #29302b #252c27 #161a17')},
  {id:'plum',name:'Plum', // muted purple
    light:set('#f7f5f7 #fffefe #2a242a #6a5f69 #9c999c #807480 #dfd5dd #e8dae5 #72506c #785672 #b03a45 #fae4e5 #706a6f #fffeff #faf6f9 #f3edf2 #f4eef3 #e7dde5'),
    dark: set('#1a171a #242024 #e9e4e8 #b1a7b0 #6c686b #968b95 #453d44 #4b3b49 #d0aeca #775871 #ef949a #4b2c31 #928d92 #1a171a #242024 #2e292e #2a252a #1a171a')}
]
export const paletteOf=id=>PALETTES.find(p=>p.id===id)||PALETTES[0]

// The reader's own main color, in place of the theme's. Any color works: it is made darker or lighter
// only as far as it needs to stay readable on the theme's surfaces, light and dark.
export const MAIN_COLORS=[['Blue','#3b63bd'],['Teal','#1b7480'],['Green','#3c7a45'],['Amber','#94600f'],['Rose','#b04a78'],['Purple','#7452b3']]
export const isColor=text=>/^#[0-9a-f]{6}$/i.test(text)
const channels=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
const toHex=list=>'#'+list.map(c=>Math.round(c).toString(16).padStart(2,'0')).join('')
const luminance=hex=>channels(hex).map(c=>c/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0)
export function contrast(a,b){
  const [x,y]=[luminance(a),luminance(b)].sort((m,n)=>n-m)
  return (x+.05)/(y+.05)
}
const mix=(a,b,k)=>{const to=channels(b);return toHex(channels(a).map((c,i)=>c+(to[i]-c)*k))}
function readable(color,toward,backs){
  for(let k=0;k<1;k+=.02){const c=mix(color,toward,k);if(backs.every(b=>contrast(c,b)>=4.5))return c}
  return toward
}
const SURFACES=['bg','paper','page','bar','side','now','tint']
export function withMainColor(colors,color,dark){
  if(!isColor(color))return colors
  return {...colors,accent:readable(color,dark?'#ffffff':'#000000',SURFACES.map(n=>colors[n])),fill:readable(color,'#000000',['#ffffff'])}
}
// The hue slider: one hue as a color of medium strength, and the hue of any color.
export function fromHue(hue){
  const f=n=>{const k=(n+hue/30)%12;return 255*(.42-.231*Math.max(-1,Math.min(k-3,9-k,1)))}
  return toHex([f(0),f(8),f(4)])
}
export function hueOf(color){
  const [r,g,b]=channels(color),max=Math.max(r,g,b),d=max-Math.min(r,g,b)
  if(!d)return 0
  return Math.round(60*(max===r?(g-b)/d+6:max===g?(b-r)/d+2:(r-g)/d+4))%360
}
export function paletteVariables(id,color=''){
  const palette=paletteOf(id),light=withMainColor(palette.light,color,false),dark=withMainColor(palette.dark,color,true)
  return Object.fromEntries(NAMES.map(n=>['--'+n,`light-dark(${light[n]},${dark[n]})`]))
}
