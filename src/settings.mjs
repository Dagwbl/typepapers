// Practice settings: defaults, and the few places where one control stands for two stored values.
// Stored names stay as they were, so settings saved by earlier versions keep working.
import {spans,citations,SYMBOLS} from './academic.mjs'

export const DEFAULTS=Object.freeze({language:'zh-CN',articleSound:true,articleSoundSpeed:1,articleSoundVolume:80,voice:'',
  autoPlayFirstSentence:false,wordSound:true,repeats:1,delay:.5,keyboardSound:false,effectSound:false,effectVolume:30,collectWrong:true,notebookThreshold:3,notebookColor:'#aaaaaa',
  outline:true,notes:true,side:'auto',syncNote:true,hideCitations:true,references:true,links:true,numbers:true,math:true,abbreviations:false,sentenceErrors:true,ignoreSimple:false,autoAdvance:true,stopOnError:false,bracketed:false,brackets:false,signs:false,quotes:false,stops:false,hyphens:false,skipAlso:Object.freeze([]),skipSpace:false,ignoreCase:false,mask:false,size:18,serif:false,lineSpacing:1.6,sentenceGap:.18,paragraphGap:1,textWidth:800,align:'left',sentenceFlow:false,typewriter:true,theme:'system',palette:'slate',layout:3})

// Saved choices from the profile, keeping only values of the expected type.
export function loadSettings(options,values){
  for(const key of Object.keys(options)){
    const value=values[key]
    if(key==='skipAlso'){if(Array.isArray(value))options[key]=value.filter(v=>v&&typeof v==='string')}
    else if(typeof value===typeof options[key])options[key]=value
  }
  // One Punctuation choice used to cover every symbol.
  if(values.ignoreSymbol===true)for(const name of SYMBOLS)options[name]=true
}

// Dictation, the outline and the sentence notes are switched in the practice view, so a settings reset leaves them alone.
export function resetSettings(options){
  const {mask,outline,notes,side}=options
  Object.assign(options,DEFAULTS,{mask,outline,notes,side})
}

// Automatic reading: 'off', 'typing' (once typing starts) or 'open' (as soon as a paper opens).
export const autoRead={
  get:o=>!o.articleSound?'off':o.autoPlayFirstSentence?'open':'typing',
  set(o,value){
    o.articleSound=value!=='off'
    // Keep the choice while reading is off, so the Auto button in the practice view restores it.
    if(value!=='off')o.autoPlayFirstSentence=value==='open'
  }
}
export const typingSounds={
  get:o=>o.keyboardSound?(o.effectSound?'both':'keys'):o.effectSound?'mistakes':'off',
  set(o,value){
    o.keyboardSound=value==='keys'||value==='both'
    o.effectSound=value==='mistakes'||value==='both'
  }
}

// Starting points for the reading panel. Comfortable is the default look. None of them changes the theme.
const LAYOUT_KEYS=['size','serif','lineSpacing','sentenceGap','paragraphGap','textWidth','align','sentenceFlow']
export const READING_PRESETS=[
  {id:'compact',name:'Compact',values:{size:16,serif:false,lineSpacing:1.4,sentenceGap:.06,paragraphGap:.5,textWidth:960,align:'left',sentenceFlow:false}},
  {id:'comfortable',name:'Comfortable',values:Object.fromEntries(LAYOUT_KEYS.map(k=>[k,DEFAULTS[k]]))},
  {id:'paper',name:'Like the paper',values:{size:19,serif:true,lineSpacing:1.5,sentenceGap:.18,paragraphGap:.75,textWidth:720,align:'justify',sentenceFlow:true}}
]
export function applyPreset(options,id){Object.assign(options,READING_PRESETS.find(p=>p.id===id)?.values)}
export const readingPreset=options=>READING_PRESETS.find(p=>LAYOUT_KEYS.every(k=>options[k]===p.values[k]))?.id||''

// Reading layout as classes and CSS variables for the practice page.
export function readingLayout(o){
  return {
    class:{serif:o.serif,justify:o.align==='justify',flow:o.sentenceFlow,typewriter:o.typewriter},
    style:{'--size':o.size+'px','--leading':o.lineSpacing,'--sentence-gap':o.sentenceGap+'em','--para-gap':o.paragraphGap+'em','--measure':o.textWidth+'px'}
  }
}

// What Type Papers can type for the reader, each with an example of what it covers.
export const FILLS=[
  ['numbers','Numbers','18.5%'],
  ['references','Figures and tables','Fig. 3'],
  ['math','Equations','w = 0.4'],
  ['links','Links','DOIs, URLs'],
  ['abbreviations','Abbreviations','XRD'],
  ['stops','Punctuation','. , ; :'],
  ['signs','Signs','% ° ± = /'],
  ['quotes','Quotes','" "'],
  ['hyphens','Hyphens','-']
]
// Brackets have one choice: type them, skip the marks, or skip them with the text inside.
export const bracketMode={
  get:o=>o.bracketed?'text':o.brackets?'marks':'type',
  set(o,value){
    o.bracketed=value==='text'
    o.brackets=value==='marks'
  }
}
// How much of a sentence is left to type. Each level sets every fill; the reader's own rules stay as they are.
const FILL_KEYS=[...FILLS.map(([key])=>key),'bracketed','brackets']
const level=(id,name,hint,...on)=>({id,name,hint,values:Object.fromEntries(FILL_KEYS.map(key=>[key,on.includes(key)]))})
const data=['numbers','references','math','links']
export const TYPING_LEVELS=[
  level('all','Everything','You type every character you see.'),
  level('text','Skip data','You type words and punctuation. Numbers, figures, equations and links are filled in.',...data),
  level('words','Words only','You type only words. Data and symbols are filled in.',...data,'stops','signs','quotes','brackets')
]
export const typingLevel={
  get:o=>TYPING_LEVELS.find(l=>FILL_KEYS.every(k=>o[k]===l.values[k]))?.id||'',
  set(o,id){Object.assign(o,TYPING_LEVELS.find(l=>l.id===id)?.values)}
}
export const SAMPLE='Tested to www.astm.org methods, the "oven-dry" mortar (type A) lost 18.5% of its XRD peak in Fig. 3 at w = 0.4 [12].'

// The sample split into typed and filled parts by the same rules as practice.
export function sampleParts(options,text=SAMPLE){
  const ranges=spans(text,options),hidden=options.hideCitations?citations(text):[]
  const within=(list,i)=>list.some(([a,b])=>a<=i&&i<b)
  const parts=[]
  Array.from(text).forEach((c,i)=>{
    if(within(hidden,i))return
    const filled=within(ranges,i)
    if(parts.at(-1)?.filled===filled)parts.at(-1).text+=c
    else parts.push({text:c,filled})
  })
  return parts
}

// Which side panels show. A wide page has room for both; a medium one for the one chosen last;
// on a slim page a panel opens over the text only when asked for. The reading layout panel takes the right side.
export function sidePanels(size,{outline,notes,side},drawer,reading,hasOutline){
  if(size==='wide')return {outline:outline&&hasOutline,notes:notes&&!reading}
  if(reading)return {outline:false,notes:false}
  const wanted=side==='auto'?(outline&&hasOutline?'outline':notes?'notes':'none'):side
  const open=size==='slim'?drawer:wanted==='outline'&&!hasOutline?'notes':wanted
  return {outline:open==='outline'&&hasOutline,notes:open==='notes'}
}
