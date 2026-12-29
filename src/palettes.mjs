import {HIGHLIGHT_COLORS} from './notebook.mjs'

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
  // Published themes that people already read and write in, with their own colors. Links and licenses are in
  // addon/NOTICE.txt. Most are made for code, so a text color is moved a little darker or lighter where it
  // would be too faint for reading sentences.
  {id:'flexoki',name:'Flexoki', // printing ink on warm paper, by Steph Ango
    light:set('#f2f0e5 #fffcf0 #100f0f #575653 #9a9892 #6f6e69 #dad8ce #e6e4d9 #1c6c66 #24837b #af3029 #ffe1d5 #6e6d68 #fffcf0 #f2f0e5 #f2f0e5 #f2f0e5 #e6e4d9'),
    dark: set('#100f0f #1c1b1a #cecdc3 #9f9d96 #6f6e69 #6f6e69 #343331 #282726 #3aa99f #24837b #e8705f #3e1715 #9f9d96 #100f0f #1c1b1a #1c1b1a #282726 #100f0f')},
  {id:'solarized',name:'Solarized', // low glare on cream or deep teal, by Ethan Schoonover
    light:set('#eee8d5 #fdf6e3 #073642 #53676e #839496 #657b83 #caccc0 #dbe5e0 #1d689e #217ab9 #bf2c29 #f9ddcc #566c73 #fdf6e3 #eee8d5 #eee8d5 #eee8d5 #e5e1d0'),
    dark: set('#002b36 #073642 #eee8d5 #93a1a1 #5a6f76 #839496 #30525c #0a435d #6bb0e0 #217ab9 #e87674 #372d34 #93a1a1 #002b36 #073642 #073642 #073642 #002b36')},
  {id:'everforest',name:'Everforest', // soft forest greens, by Sainnhe Park
    light:set('#f4f0d9 #fdf6e3 #2d353b #58666d #8c978a #708089 #e0dcc7 #eaedc8 #616f01 #6e7e01 #b83f3d #fde3da #5c6a72 #fdf6e3 #f4f0d9 #efebd4 #f4f0d9 #e6e2cc'),
    dark: set('#232a2e #343f44 #d3c6aa #9faba2 #7a8478 #859289 #475258 #3c4841 #a7c080 #6b7b52 #ea9193 #493b40 #9faba2 #2d353b #232a2e #232a2e #343f44 #2d353b')},
  {id:'nord',name:'Nord', // cool arctic blue-grays, by Sven Greb and Arctic Ice Studio
    light:set('#e5e9f0 #eceff4 #2e3440 #4c566a #888f9e #757e8f #cdd3df #d3e3eb #496586 #5778a0 #974d54 #e7dee3 #4c566a #eceff4 #e5e9f0 #e5e9f0 #dfe4ed #d8dee9'),
    dark: set('#2e3440 #3b4252 #eceff4 #b5bcc9 #6f788a #99a1b0 #4c566a #414c60 #8fc4d3 #5778a0 #d89fa4 #3f3945 #a7aebb #2e3440 #3b4252 #3b4252 #3b4252 #2e3440')},
  {id:'rosepine',name:'Rosé Pine', // muted mauve on rose white, by the Rosé Pine authors
    light:set('#f2e9e1 #fffaf3 #464261 #625f77 #9590a2 #797593 #dfdad9 #ede5e5 #726086 #826e98 #995468 #f3e6e2 #6a6781 #faf4ed #fffaf3 #f4ede8 #f2e9e1 #e4ddd9'),
    dark: set('#191724 #1f1d2e #e0def4 #908caa #6e6a86 #6e6a86 #403d52 #3b344b #c4a7e7 #826e98 #eb7294 #43293a #908caa #191724 #1f1d2e #1f1d2e #26233a #191724')}
]
// The themes that these replaced, for settings saved before.
export const RENAMED={slate:'nord',graphite:'zotero',ivory:'flexoki',sage:'everforest',plum:'rosepine'}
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
// Match the order of Zotero.Annotations.COLORS in the reader toolbar.
const annotationColors=new Map(HIGHLIGHT_COLORS.map(([hex,name])=>[name,hex]))
const speakerColors=['Yellow','Red','Green','Blue','Purple','Magenta','Orange','Grey'].map(name=>annotationColors.get(name))
export const SPEAKER_COUNT=speakerColors.length
export function speakerPalette(colors,dark){
  const alpha=dark ? .18 : .14
  // Check the actual surfaces behind the translucent labels, including Read Aloud.
  const backgrounds=[colors.page,colors.now,colors.tint,colors.bad].flatMap(surface=>
    speakerColors.map(color=>mix(surface,color,alpha)))
  const ink=readable(colors.ink,dark?'#ffffff':'#000000',backgrounds)
  const labels=speakerColors.map(color=>`rgb(${channels(color).join(' ')} / ${alpha})`)
  return {ink,labels,backgrounds}
}
export function paletteVariables(id,color=''){
  const palette=paletteOf(id),light=withMainColor(palette.light,color,false),dark=withMainColor(palette.dark,color,true)
  const variables=Object.fromEntries(NAMES.map(n=>['--'+n,`light-dark(${light[n]},${dark[n]})`]))
  const day=speakerPalette(light,false),night=speakerPalette(dark,true)
  variables['--speaker-ink']=`light-dark(${day.ink},${night.ink})`
  day.labels.forEach((label,i)=>{
    variables['--speaker-'+i]=`light-dark(${label},${night.labels[i]})`
  })
  return variables
}
