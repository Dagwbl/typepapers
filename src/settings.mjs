// Practice settings: defaults, and the few places where one control stands for two stored values.
// Stored names stay as they were, so settings saved by earlier versions keep working.
import {spans} from './academic.mjs'

export const DEFAULTS=Object.freeze({language:'zh-CN',articleSound:true,articleSoundSpeed:1,articleSoundVolume:80,voice:'',
  autoPlayFirstSentence:false,wordSound:true,repeats:1,delay:.5,keyboardSound:false,effectSound:false,effectVolume:30,collectWrong:true,notebookThreshold:3,notebookColor:'#aaaaaa',
  outline:true,notes:true,syncNote:true,hideCitations:true,references:true,links:true,numbers:true,math:true,abbreviations:false,sentenceErrors:true,ignoreSimple:false,autoAdvance:true,stopOnError:false,ignoreSymbol:false,skipSpace:false,ignoreCase:false,mask:false,size:18,serif:false,lineSpacing:1.6,sentenceGap:.18,paragraphGap:1,textWidth:800,align:'left',sentenceFlow:false,theme:'system',layout:3})

// Dictation, the outline and the sentence notes are switched in the practice view, so a settings reset leaves them alone.
export function resetSettings(options){
  const {mask,outline,notes}=options
  Object.assign(options,DEFAULTS,{mask,outline,notes})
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

// Reading layout for the practice page and the preview in Settings, so both follow the same rules.
export function readingLayout(o){
  return {
    class:{serif:o.serif,justify:o.align==='justify',flow:o.sentenceFlow},
    style:{'--size':o.size+'px','--leading':o.lineSpacing,'--sentence-gap':o.sentenceGap+'em','--para-gap':o.paragraphGap+'em','--measure':o.textWidth+'px'}
  }
}

// What Type Papers can type for the reader, each with an example of what it covers.
export const FILLS=[
  ['numbers','Numbers','18.5%'],
  ['references','References','Fig. 3, [12]'],
  ['links','Links','DOIs, URLs'],
  ['math','Equations','w = 0.4'],
  ['abbreviations','Abbreviations','XRD'],
  ['ignoreSymbol','Punctuation','. , ;']
]
export const SAMPLE='Tested to www.astm.org methods, the XRD peaks in Fig. 3 fell by 18.5% at w = 0.4 [12].'

// The sample split into typed and filled parts by the same rules as practice.
export function sampleParts(options,text=SAMPLE){
  const ranges=spans(text,options),hidden=options.hideCitations?spans(text,{hideCitations:true}):[]
  const within=(list,i)=>list.some(([a,b])=>a<=i&&i<b)
  const parts=[]
  Array.from(text).forEach((c,i)=>{
    if(within(hidden,i))return
    const filled=within(ranges,i)||!!options.ignoreSymbol&&/\p{P}/u.test(c)
    if(parts.at(-1)?.filled===filled)parts.at(-1).text+=c
    else parts.push({text:c,filled})
  })
  return parts
}
