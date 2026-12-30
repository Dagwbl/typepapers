// Practice settings: defaults, and the few places where one control stands for two stored values.
// Stored names stay as they were, so settings saved by earlier versions keep working.
import {spans,citations,skipEntries,SYMBOLS} from './academic.mjs'
import {cleanShortcuts} from './shortcuts.mjs'
import {wordsFor} from './hiding.mjs'
import {listener, LISTENERS} from './listener-models.js'

// Rules that come with Type Papers. They can be switched off but not removed.
// Text in brackets leaves brackets attached to a word, as in Al(OH)3.
export const READY_RULES=Object.freeze([
  {name:'Text in brackets',text:'/\\B\\(([^()]|\\([^()]*\\))*\\)/',on:false}
].map(Object.freeze))
const readyRule=text=>READY_RULES.find(r=>r.text===text)
// The dictation of the Mac hears better than the plugin's own model. On Windows it opens a window, so there the model listens.
const onMac=/Mac/.test(globalThis.navigator?.platform)
export const DEFAULTS=Object.freeze({language:'zh-CN',shortcuts:Object.freeze({}),translateOnline:false,translateAll:false,articleSound:true,articleSoundSpeed:1,articleSoundVolume:80,voice:'',wordVoice:'',listenWith:onMac?'system':'own',voiceInvite:true,
  autoPlayFirstSentence:false,wordSound:true,repeats:1,delay:.5,keyboardSound:false,effectSound:false,effectVolume:30,collectWrong:true,notebookThreshold:3,notebookColor:'#aaaaaa',cardFront:'word',cardAnswer:'type',cardSentence:'show',cardMeaning:'both',newWords:20,
  outline:true,notes:true,side:'auto',syncNote:true,hideCitations:true,references:true,links:true,numbers:true,math:true,abbreviations:false,speakerLabels:false,sentenceErrors:true,ignoreSimple:false,autoAdvance:true,repeatAfter:false,stopOnError:false,brackets:false,signs:false,quotes:false,stops:false,hyphens:false,rules:READY_RULES,skipSpace:false,spaceSkipsWord:false,ignoreCase:false,mask:false,veil:false,wordsAhead:2,hideWith:'dictation',size:18,serif:false,lineSpacing:1.6,sentenceGap:.18,paragraphGap:1,textWidth:800,align:'left',sentenceFlow:false,typewriter:true,theme:'system',palette:'zotero',mainColor:'',layout:5})

// Saved choices from the profile, keeping only values of the expected type.
export function loadSettings(options,values){
  for(const key of Object.keys(options)){
    const value=values[key]
    if(key==='shortcuts')options.shortcuts=cleanShortcuts(value)
    else if(key==='rules'){
      const saved=(Array.isArray(value)?value:[]).filter(r=>r?.text&&typeof r.text==='string').map(({text,on})=>({text,on:on===true}))
      options.rules=[...READY_RULES.map(r=>({...r,on:saved.find(s=>s.text===r.text)?.on??r.on})),...saved.filter(r=>!readyRule(r.text))]
    }
    else if(key==='listenWith'){
      if(value==='system'||Object.hasOwn(LISTENERS,value))options.listenWith=value
    }
    else if(typeof value===typeof options[key])options[key]=value
  }
  // The hidden part used to be counted in characters.
  if(values.wordsAhead===undefined&&typeof values.ahead==='number')options.wordsAhead=wordsFor(values.ahead)
  // One Punctuation choice used to cover every symbol.
  if(values.ignoreSymbol===true)for(const name of SYMBOLS)options[name]=true
}

// The reader's own rules. Each change makes a new list, so the defaults stay as they are.
export function addRules(options,text){
  const added=[...new Set(skipEntries(text))],known=options.rules.map(r=>r.text)
  options.rules=[...options.rules.map(r=>added.includes(r.text)?{...r,on:true}:r),
    ...added.filter(t=>!known.includes(t)).map(text=>({text,on:true}))]
}
export function switchRule(options,text,on){options.rules=options.rules.map(r=>r.text===text?{...r,on}:r)}
export function removeRule(options,text){if(!readyRule(text))options.rules=options.rules.filter(r=>r.text!==text)}

// Hidden text, the way of speaking, translations, the outline and the sentence notes are switched in the practice view, so a settings reset leaves them alone.
// A closed invitation to the natural voice stays closed too.
export function resetSettings(options){
  const {language,translateOnline,translateAll,mask,veil,wordsAhead,hideWith,repeatAfter,outline,notes,side,voiceInvite}=options
  Object.assign(options,DEFAULTS,{language,translateOnline,translateAll,mask,veil,wordsAhead,hideWith,repeatAfter,outline,notes,side,voiceInvite})
}

// What listens when you speak: the plugin's own model or the dictation of the computer.
export const engines = system => [...Object.entries(LISTENERS).map(([id,model])=>[id,model.name]),...(system?[['system','System']]:[])]
export function listenHint(engine,system){
  if(engine!=='system'||!system)return (engine==='tinyasr'?'Experimental English recognition. ':'English recognition. ')+'Downloads '+listener(engine).download+' the first time you use it. Works offline after that.'
  return system==='mac'?"Uses your Mac's dictation, which shows its own microphone. No download. Apple's privacy terms apply."
    :'Uses Windows voice typing, which shows its own window and sends your voice to Microsoft. No download, and light on slow computers.'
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
  ['brackets','Brackets','( ) [ ]'],
  ['quotes','Quotes','" "'],
  ['hyphens','Hyphens','-']
]
// How much of a sentence is left to type. Each level sets every fill; the reader's own rules stay as they are.
const FILL_KEYS=FILLS.map(([key])=>key)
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
