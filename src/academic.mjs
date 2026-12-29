// TypeWords TypingArticle.next skips token types. Keep original offsets for PDFs.
import {speedOf,accuracyOf} from './study.mjs'
const rules=[
 ['references',/\[(?:\d+[\s,;–-]*)+\]|\b(?:fig(?:ure)?s?|tables?|eq(?:uation)?s?)\.?\s*\d+[a-z]?(?:\([a-z]\))?(?:\s*[-–—]\s*(?:\d+[a-z]?|[a-z]|\([a-z]\)))?|\((?:[\p{L}.'’& -]+,\s*)?\d{4}[a-z]?(?:;\s*[\p{L}.'’& -]+,\s*\d{4}[a-z]?)*\)/giu],
 ['links',/(?:https?:\/\/|www\.|(?:doi:\s*)?10\.\d{4,9}\/)\S*?[\w/](?=[.,;:!?)]*(?:\s|$))/gi],
 ['math',/\$[^$\n]+\$|\b[a-zα-ω]\s*(?:[<>=≤≥≈±]+)\s*[-+]?(?:\d*\.?\d+|[a-zα-ω])(?:\s*[+*/−-]\s*[\w.]+)*/gi],
 ['numbers',/(?<![\p{L}\d-])[-+−]?\d+(?:[.,]\d+)*(?:[%°]|[eE][+-]?\d+)?(?:\s*(?:±|[-–—])\s*[-+]?\d+(?:[.,]\d+)*(?:[%°]|[eE][+-]?\d+)?)?(?![\p{L}\d])/gu],
 ['abbreviations',/\b[A-Z]{2,}(?:-\d+)?\b/g]
]
// Symbols by group, one character at a time. Signs are every symbol the other groups leave out.
// A point or comma inside a number belongs to it, as in 18.5, and an apostrophe inside a word is no quote.
const symbols=[
 ['brackets',/[\p{Ps}\p{Pe}]/gu],
 ['signs',/(?![\p{Ps}\p{Pe}\p{Pi}\p{Pf}\p{Pd}"'′″−.,;:!?…])[\p{P}\p{S}]/gu],
 ['quotes',/["″]|[\p{Pi}\p{Pf}'′](?!(?<=\p{L}.)\p{L})/gu],
 ['stops',/[;:!?…]|[.,](?!(?<=\d.)\d)/gu],
 ['hyphens',/[\p{Pd}−]/gu]
]
export const SYMBOLS=symbols.map(([name])=>name)
// Text as a keyboard types it, the way extraction stores a paper's sentences.
export const plain=text=>text.normalize('NFKC').replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—−]/g,'-')
// The reader's own list: a run of symbols such as "()%" adds each symbol, text adds whole words or phrases,
// and /…/ is one regular expression.
const pattern=/^\/(.+)\/([imsu]*)$/s
export function skipEntries(text){
  const clean=plain(text).trim()
  if(pattern.test(clean))return [clean]
  return /[\p{L}\p{N}]/u.test(clean)?clean.replace(/\s+/g,' ').split(/,(?:\s|$)/).map(s=>s.trim()).filter(Boolean):Array.from(clean.replace(/\s/g,''))
}
// "MPa" also matches in "40MPa", but never inside a longer word. Throws on a regular expression with an error.
export function entryRule(entry){
  const own=entry.match(pattern)
  if(own){
    const flags='g'+own[2].replace('u','')
    // Unicode rules allow \p{L}, but reject harmless escapes such as \-.
    try{return new RegExp(own[1],flags+'u')}catch{return new RegExp(own[1],flags)}
  }
  const before=/^\p{L}/u.test(entry)?'(?<!\\p{L})':/^\p{N}/u.test(entry)?'(?<![\\p{L}\\p{N}])':''
  const after=/[\p{L}\p{N}]$/u.test(entry)?'(?![\\p{L}\\p{N}])':''
  return new RegExp(before+entry.replace(/[\\^$.*+?()[\]{}|\/]/g,'\\$&')+after,'gu')
}
function entryRanges(entry,text){
  try{return Array.from(text.matchAll(entryRule(entry))).filter(m=>m[0]).map(m=>[m.index,m.index+m[0].length])}
  catch{return []}
}
// What a rule is called in Settings.
export const entryKind=entry=>pattern.test(entry)?'Regex':!/[\p{L}\p{N}]/u.test(entry)?'Symbol':entry.includes(' ')?'Phrase':'Word'
// What entries fill in: how many places in these sentences, with a few examples.
export function skipPreview(entries,sentences){
  try{entries.forEach(entryRule)}catch(e){return {error:e.message.replace(/^.*\/[a-z]*: /s,''),count:0,examples:[]}}
  const found=new Set(),start=Date.now()
  let count=0
  for(const text of sentences){
    for(const entry of entries)for(const [a,b] of entryRanges(entry,text)){count++;if(found.size<4)found.add(text.slice(a,b))}
    if(Date.now()-start>500)return {error:'it is too slow',count:0,examples:[]}
  }
  return {count,examples:[...found]}
}
// Widen a match so removing it leaves one space: "steel [4]." -> "steel." and "steel [4] and" -> "steel and".
function widen(text,index,length){
  let end=index+length
  if(text[end]===' ')end++
  const start=text[index-1]===' '&&(end===text.length||/[.,;:!?)]/.test(text[end]))&&text[end-1]!==' '?index-1:index
  return [start,end]
}
function merge(ranges){
  const result=[]
  for(const r of ranges.sort((a,b)=>a[0]-b[0])){
    const prior=result.at(-1)
    if(prior&&r[0]<=prior[1])prior[1]=Math.max(prior[1],r[1])
    else result.push([...r])
  }
  return result
}
// In-text citation markers that can go without changing the sentence: "[4]", "[2, 5–7]",
// "(Smith et al., 2020; Lee 2019)". A numbered citation used as a noun is needed: "as shown in [4]".
const numbered=/\[\s*\d{1,3}[a-z]?(?:\s*(?:[,;]|[-–—]|and)\s*\d{1,3}[a-z]?)*\s*\]/g
const author="(?:(?:van|von|de) )?\\p{Lu}[\\p{L}.,'’&\\- ]{0,140}?,?\\s+(?:19|20)\\d{2}[a-z]?(?:,\\s*(?:19|20)\\d{2}[a-z]?)*"
const authorYear=new RegExp("\\((?:(?:e\\.\\s?g\\.|see|cf\\.|i\\.\\s?e\\.)[,\\s]+)?"+author+"(?:;\\s*"+author+")*\\)","gu")
const narrative=/(?:^|\b(?:in|see|from|by|of|to|and|or|with|cf\.|refs?\.|references?)\s*)$/i
const isNoun=(text,index)=>narrative.test(text.slice(Math.max(0,index-24),index).trimEnd())
export function citations(text){
  const found=[]
  for(const m of text.matchAll(numbered))if(!isNoun(text,m.index))found.push(widen(text,m.index,m[0].length))
  for(const m of text.matchAll(authorYear))found.push(widen(text,m.index,m[0].length))
  return merge(found)
}
// Numbered citations the sentence needs. They show as superscripts that nobody has to type.
export function raisedCitations(text){
  return Array.from(text.matchAll(numbered)).filter(m=>isNoun(text,m.index)).map(m=>[m.index,m.index+m[0].length])
}
// Words of a sentence with hidden ranges left out, keeping their offsets in the full text.
// Each raised range becomes a word of its own, marked "raised".
export function visibleWords(text,hidden=[],raised=[]){
  const within=(ranges,i)=>ranges.some(([a,b])=>a<=i&&i<b),inside=i=>within(hidden,i)
  const masked=hidden.length||raised.length?text.replace(/[^]/g,(c,i)=>inside(i)?' ':within(raised,i)?'x':c):text
  const words=[]
  for(const m of masked.matchAll(/\S+/g)){
    const end=m.index+m[0].length
    const cuts=[m.index,...raised.flat().filter(i=>m.index<i&&i<end),end]
    for(let i=0;i<cuts.length-1;i++){
      const word={start:cuts[i],end:cuts[i+1],word:text.slice(cuts[i],cuts[i+1])}
      if(within(raised,word.start))word.raised=true
      words.push(word)
    }
  }
  words.forEach((w,i)=>{
    const next=words[i+1]?.start??text.length
    w.nextSpace=next>w.end&&Array.from(text.slice(w.end,next)).some((c,k)=>c===' '&&!inside(w.end+k))
  })
  return words
}
// The sentence as read aloud: citation markers are noise when listening.
export function uncited(text){
  return visibleWords(text,citations(text)).map(w=>w.word+(w.nextSpace?' ':'')).join('').trim()
}
// Text as a person would say it. An abbreviation's period makes a voice stop as if the
// sentence had ended, so common ones are written out.
const said=[
  [/\bet al\.(?=['’]?\S*\s|,|;|\))/g,'et al'],
  [/\be\.\s?g\.,?(?=\s)/gi,'for example,'],[/\bi\.\s?e\.,?(?=\s)/gi,'that is,'],
  [/\bvs\.(?=\s)/gi,'versus'],[/\bapprox\.(?=\s)/gi,'approximately'],[/\bca\.(?=\s*~?\d)/gi,'about'],
  [/\bFigs?\.(?=\s*\d)/gi,m=>/s\./i.test(m)?'Figures':'Figure'],[/\bEqs?\.(?=\s*\(?\d)/gi,m=>/s\./i.test(m)?'Equations':'Equation'],
  [/\bRefs?\.(?=\s*\[?\d)/gi,m=>/s\./i.test(m)?'References':'Reference'],[/\bNo\.(?=\s*\d)/g,'Number'],
  [/(\d)\s+%/g,'$1%'],
]
export function speakable(text,settings={}){
  if(settings.speakerLabels){
    for(const [start,end] of speakerRanges(text).reverse()){
      text=text.slice(0,start)+' '+text.slice(end)
    }
  }
  return said.reduce((t,[from,to])=>t.replace(from,to),uncited(text))
}
// Skip short, uppercase dialogue labels only at a sentence/line start or an explicit OCR tilde marker.
export function speakerRanges(text){
  const label=/(?:^|(?<=[.!?] +)|(?<=\n)|(?<=~))((?:(?:MR|MRS|MS|DR|PROF)\.\s+)?[A-Z][A-Z'-]{1,24}(?: +[A-Z][A-Z'-]{1,24}){0,2}):(?=\s|$)/g
  const nonSpeaker=/^(?:NOTE|NOTES|WARNING|CAUTION|IMPORTANT|ABSTRACT|SUMMARY|METHODS|RESULTS|CONCLUSION|CONCLUSIONS|EXAMPLE|REFERENCES|DOI|ISBN|URL|FIGURE|TABLE|TIME|DATE|ANSWER|QUESTION)$/;
  return Array.from(text.matchAll(label)).filter(m=>!nonSpeaker.test(m[1])).map(m=>[text[m.index-1]==='~'?m.index-1:m.index,m.index+m[0].length])
}
const speakerKey=(text,start,end)=>text.slice(start,end-1).replace(/^~/,'').replace(/\s+/g,' ')
// Assign colors in document order, independent of scrolling and playback.
export function speakerSlots(sentences){
  const slots=new Map()
  for(const text of sentences){
    if(!text.includes(':'))continue
    for(const [start,end] of speakerRanges(text)){
      const key=speakerKey(text,start,end)
      if(!slots.has(key))slots.set(key,slots.size)
    }
  }
  return slots
}
// Group labels only after scoring so every typed character keeps its source offset.
export function dialogueWords(text,words,slots=speakerSlots([text])){
  const labels=speakerRanges(text)
  if(!labels.length)return words
  const result=[]
  let i=0
  for(const [start,end] of labels){
    while(i<words.length&&words[i].start<start)result.push(words[i++])
    while(i<words.length&&words[i].start<end)i++
    const raw=speakerKey(text,start,end)
    const name=raw.toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase())
    result.push({start,speaker:{name,slot:slots.get(raw)??0}})
  }
  return result.concat(words.slice(i))
}
export function spans(text,settings){
  const ranges=settings.hideCitations?citations(text).concat(raisedCitations(text).map(([a,b])=>widen(text,a,b-a))):[]
  if(settings.speakerLabels)ranges.push(...speakerRanges(text).map(([a,b])=>widen(text,a,b-a)))
  for(const [name,re] of rules)if(settings[name]){
    for(const m of text.matchAll(re))ranges.push(widen(text,m.index,m[0].length))
  }
  for(const [name,re] of symbols)if(settings[name])for(const m of text.matchAll(re))ranges.push([m.index,m.index+m[0].length])
  for(const rule of settings.rules||[])if(rule.on)ranges.push(...entryRanges(rule.text,text))
  // Neighbours join first, so "(Fig. 3) shows" leaves one space to type, not two.
  const result=merge(merge(ranges).map(([a,b])=>text[b-1]===' '||a&&text[a-1]!==' '?[a,b]:
    text[b]===' '?[a,b+1]:a&&/^(?:$|[.,;:!?)\]]+(?:\s|$))/.test(text.slice(b))?[a-1,b]:[a,b]))
  // Never award credit for an entirely automatic line.
  return result.length===1&&result[0][0]===0&&result[0][1]===text.length?[]:result
}
export function advance(ranges,pos){
  return ranges.find(([a,b])=>a<=pos&&pos<b)?.[1]??pos
}
export const simple=new Set('the a an in on of to it is are be for or and but by this that with as was were has have had at we from can its which our their also not these those been they more than into when will such there if all between may'.split(' '))

// Adapted from TypeWords practice-articles complete() and currentPractice.
export function summary(ledger,total,attempts,hits,ms){
  const completed=ledger.finished.length
  return {completed,total,skipped:ledger.skipped.length,attempts,hits,ms:Math.round(ms),
    complete:total>0&&completed===total,
    accuracy:accuracyOf(hits,attempts)||0,
    speed:speedOf(hits,ms)||0}
}
export function newRun(){
  return {finished:[],skipped:[],spoken:[],unsaid:{},notCaught:[],errors:Object.create(null),difficult:{},misses:{},partial:false,saved:false}
}
export function mark(run,i,completed){
  if(run.finished.includes(i))return false
  if(!completed){
    if(!run.skipped.includes(i))run.skipped.push(i)
    return false
  }
  run.skipped=run.skipped.filter(n=>n!==i)
  run.finished.push(i)
  return true
}
export function aggregate(papers,states){
  const map=new Map()
  for(const {key,title,words} of papers)for(const item of words){
    let entry=map.get(item.word)
    if(!entry){
      entry={...item,errors:0,slips:0,missed:0,sources:[]}
      map.set(item.word,entry)
    }
    entry.errors+=item.errors
    entry.slips+=item.slips||0
    entry.missed+=item.missed||0
    if(item.saved)entry.saved=true
    if(item.first&&!(entry.first<=item.first))entry.first=item.first
    entry.sources.push({...item.source,pdf:key,title})
    if(item.last>=entry.last)Object.assign(entry,{last:item.last,status:item.status,state:item.state,source:item.source})
  }
  for(const entry of map.values()){
    const state=states(entry.word)
    if(state)Object.assign(entry,state)
  }
  return [...map.values()]
}
