// TypeWords TypingArticle.next skips token types. Keep original offsets for PDFs.
const rules=[
 ['references',/\[(?:\d+[\s,;–-]*)+\]|\b(?:fig(?:ure)?s?|tables?|eq(?:uation)?s?)\.?\s*\d+[a-z]?(?:\([a-z]\))?(?:\s*[-–—]\s*(?:\d+[a-z]?|[a-z]|\([a-z]\)))?|\((?:[\p{L}.'’& -]+,\s*)?\d{4}[a-z]?(?:;\s*[\p{L}.'’& -]+,\s*\d{4}[a-z]?)*\)/giu],
 ['links',/(?:https?:\/\/|www\.|(?:doi:\s*)?10\.\d{4,9}\/)\S*?[\w/](?=[.,;:!?)]*(?:\s|$))/gi],
 ['math',/\$[^$\n]+\$|\b[a-zα-ω]\s*(?:[<>=≤≥≈±]+)\s*[-+]?(?:\d*\.?\d+|[a-zα-ω])(?:\s*[+*/−-]\s*[\w.]+)*/gi],
 ['numbers',/(?<![\p{L}\d-])[-+−]?\d+(?:[.,]\d+)*(?:[%°]|[eE][+-]?\d+)?(?:\s*(?:±|[-–—])\s*[-+]?\d+(?:[.,]\d+)*(?:[%°]|[eE][+-]?\d+)?)?(?![\p{L}\d])/gu],
 ['abbreviations',/\b[A-Z]{2,}(?:-\d+)?\b/g]
]
export function spans(text,settings){
  const ranges=[]
  for(const [name,re] of rules)if(settings[name]){
    for(const m of text.matchAll(re)){
      let end=m.index+m[0].length
      if(text[end]===' ')end++
      const start=text[m.index-1]===' '&&(end===text.length||/[.,;:!?]/.test(text[end]))&&text[end-1]!==' '?m.index-1:m.index
      ranges.push([start,end])
    }
  }
  const result=[]
  for(const r of ranges.sort((a,b)=>a[0]-b[0])){
    const prior=result.at(-1)
    if(prior&&r[0]<=prior[1])prior[1]=Math.max(prior[1],r[1])
    else result.push(r)
  }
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
    accuracy:attempts?Math.round(1000*hits/attempts)/10:0,
    speed:ms>1000?Math.round(hits*12000/ms):0}
}
export function newRun(){
  return {finished:[],skipped:[],errors:Object.create(null),difficult:{},partial:false,saved:false}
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
      entry={...item,errors:0,sources:[]}
      map.set(item.word,entry)
    }
    entry.errors+=item.errors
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
