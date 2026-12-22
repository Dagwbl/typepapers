// Word notebook: words you keep mistyping plus words you mark in Zotero.
// Pure helpers so the merging, filtering and context marking can be tested in Node.
export const GREY='#aaaaaa'
export const THRESHOLD=3
// Zotero's annotation colors.
export const HIGHLIGHT_COLORS=[['#aaaaaa','Grey'],['#ffd400','Yellow'],['#ff6666','Red'],['#5fb236','Green'],['#2ea8e5','Blue'],['#a28ae5','Purple'],['#e56eee','Magenta'],['#f19837','Orange']]
const MAX_WORDS=8

// Trim punctuation around a highlight, fold case and reject sentences.
export function normalizeTerm(raw){
  const text=String(raw||'').replace(/[\u00ad\u200b]/g,'').replace(/[‐‑–]/g,'-').replace(/\s+/g,' ')
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'').trim()
  if(!text||!/\p{L}/u.test(text)||text.length>80)return null
  const words=text.split(' ')
  if(words.length>MAX_WORDS)return null
  // Keep acronyms and chemical names (LC3, CO2) but fold a sentence-initial capital.
  const display=words.map(w=>/^\p{Lu}[\p{Ll}'-]*$/u.test(w)?w.toLowerCase():w).join(' ')
  return {key:display.toLowerCase(),text:display,kind:words.length>1?'phrase':'word'}
}

// typed: aggregate() output (one item per word, with sources across papers).
// marks: highlights returned by the library bridge.
// state(key): the shared {status,state} review record, or null.
export function buildNotebook({typed=[],marks=[],threshold=THRESHOLD,state=()=>null}){
  const map=new Map()
  const entry=(key,text,kind)=>{
    if(!map.has(key))map.set(key,{key,word:key,text,kind,errors:0,missed:0,marks:0,sources:[],added:Infinity,last:0,status:'active',state:{},comment:''})
    return map.get(key)
  }
  for(const v of typed){
    // Before v1.3 every wrong key counted, so one slip could add a word at once. Only
    // occasions count now (slips), and words recorded the old way need new ones to qualify.
    // A word below the threshold is kept as 'pending' (not yet in the notebook), so it can still
    // be added by hand or restored. Only reasons that reached the threshold show as badges.
    const slips=v.slips||0,missed=v.missed||0,qualifies=slips>=threshold||missed>=threshold||!!v.saved
    const e=entry(v.word,v.word,'word')
    e.qualifies=qualifies
    e.errors=!qualifies||slips>=threshold?slips:0
    e.missed=!qualifies||missed>=threshold?missed:0
    e.keys=v.errors||0
    e.saved=!!v.saved
    e.status=v.status||'active'
    e.state=v.state||{}
    e.added=Math.min(e.added,v.first||v.last||0)
    e.last=Math.max(e.last,v.last||0)
    for(const s of v.sources||[])e.sources.push({type:'typing',pdf:s.pdf,title:s.title,page:s.page,id:s.id,key:s.key})
  }
  for(const m of marks){
    const term=normalizeTerm(m.text)
    if(!term)continue
    const e=entry(term.key,term.text,term.kind)
    e.marks++
    if(m.comment&&!e.comment)e.comment=m.comment.trim()
    e.added=Math.min(e.added,m.added||0)
    e.last=Math.max(e.last,m.added||0)
    e.sources.push({type:'highlight',pdf:m.pdf,title:m.title,page:m.page,label:m.label,annotation:m.key,text:m.text,color:m.color})
  }
  for(const e of map.values()){
    if(!Number.isFinite(e.added))e.added=e.last
    const shared=state(e.key)
    if(shared){e.status=shared.status||e.status;e.state=shared.state||e.state;if(shared.saved)e.saved=e.qualifies=true}
    if(e.qualifies===false&&!e.marks&&e.status==='active')e.status='pending'
    if(e.qualifies===false&&e.marks){if(e.errors<threshold)e.errors=0;if(e.missed<threshold)e.missed=0}
    e.papers=new Set(e.sources.map(s=>s.pdf)).size
  }
  return [...map.values()]
}

export const isDue=(e,now=Date.now())=>e.status==='active'&&(!e.state?.due||e.state.due<=now)

const sorters={
  recent:(a,b)=>b.added-a.added||a.key.localeCompare(b.key),
  errors:(a,b)=>b.errors+b.missed-a.errors-a.missed||b.marks-a.marks||a.key.localeCompare(b.key),
  alpha:(a,b)=>a.key.localeCompare(b.key),
  due:(a,b)=>(a.state?.due||0)-(b.state?.due||0)||a.key.localeCompare(b.key)
}
export function view(entries,{source='all',status='active',query='',paper='',sort='recent'}={}){
  const q=query.trim().toLowerCase()
  return entries.filter(e=>e.status===status
    &&(source==='all'||source==='typing'&&e.errors>0||source==='spoken'&&e.missed>0||source==='added'&&e.saved&&!e.errors&&!e.missed&&!e.marks||source==='highlight'&&e.marks>0||source==='phrase'&&e.kind==='phrase')
    &&(!paper||e.sources.some(s=>s.pdf===paper))
    &&(!q||e.key.includes(q)||e.comment.toLowerCase().includes(q)))
    .sort(sorters[sort]||sorters.recent)
}

// Split a sentence into plain and marked parts. Inflected forms match by stem
// (mitigate → mitigating, mitigated) so the word still stands out in context.
export function markTerm(sentence,term){
  const text=String(sentence||'')
  if(!term)return [{text,hit:false}]
  const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  const words=term.toLowerCase().split(/\s+/).filter(Boolean)
  const stem=w=>w.length>5?esc(w.replace(/(e|es|s|ed|ing|y)$/,'')).concat('[\\p{L}]*'):esc(w)+'(?:s|es|d|ed|ing)?'
  const exact=new RegExp('(?<![\\p{L}\\p{N}])'+words.map(esc).join('[\\s-]+')+'(?![\\p{L}\\p{N}])','giu')
  const loose=new RegExp('(?<![\\p{L}\\p{N}])'+words.map(stem).join('[\\s-]+')+'(?![\\p{L}\\p{N}])','giu')
  const re=exact.test(text)?exact:loose
  re.lastIndex=0
  const out=[]
  let at=0
  for(const m of text.matchAll(re)){
    if(m.index>at)out.push({text:text.slice(at,m.index),hit:false})
    out.push({text:m[0],hit:true})
    at=m.index+m[0].length
  }
  if(at<text.length||!out.length)out.push({text:text.slice(at),hit:false})
  return out
}

// Anki imports tab-separated notes: front, back, then extra fields.
export function toTSV(entries,gloss=()=>''){
  const clean=s=>String(s||'').replace(/[\t\r\n]+/g,' ').trim()
  return entries.map(e=>[e.text,gloss(e),e.example||'',e.sources[0]?.title||'',e.comment].map(clean).join('\t')).join('\n')
}

export function relativeDue(due,now=Date.now()){
  if(!due||due<=now)return 'Due now'
  const days=Math.round((due-now)/864e5)
  if(days<1)return 'Due in '+Math.max(1,Math.round((due-now)/36e5))+' h'
  return days===1?'Due tomorrow':'Due in '+days+' days'
}
