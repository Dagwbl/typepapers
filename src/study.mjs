import {fsrs,generatorParameters,createEmptyCard,Rating,State} from 'ts-fsrs'
// Match rhetorical signals in source order. Templates preserve the author's wording.
const rules=[
  ['Contrast', /^(although|even though|whereas|while|despite|in spite of)\s+(.+?),\s+(.+)/i, '[prior finding]', '[contrasting finding]'],
  ['Motivation', /^(to (?:address|investigate|examine|test|assess|explore|determine|evaluate|understand|identify|overcome|clarify))\s+(.+?),\s+(.+)/i,'[question or gap]','[approach]'],
  ['Condition', /^(when|if|unless|given that)\s+(.+?),\s+(.+)/i,'[condition]','[outcome]'],
  ['Research gap', /\b(?:little is known about|it remains (?:unclear|unknown) (?:whether|how|why)|few studies have (?:addressed|examined|explored)|has not yet been (?:investigated|explored|established)|remains poorly understood|there is (?:a )?(?:lack of|limited evidence (?:for|on)))\b/i],
  ['Prior work', /\b(?:(?:previous|prior|recent|earlier) (?:studies|research|work) (?:has |have )?(?:shown|demonstrated|suggested|found|reported|show|suggest|indicate)(?: that)?|in line with previous (?:research|studies)|consistent with (?:previous|prior) (?:findings|research))\b/i],
  ['Purpose', /\b(?:(?:the (?:aim|objective|purpose) of (?:this|the present) study (?:was|is) to)|(?:this (?:study|paper|work)|we) (?:aims?|seeks?|sought|aimed) to|in this (?:paper|study|work),? we)\b/i],
  ['Methods', /\b(?:we (?:used|employed|conducted|examined|evaluated|compared|measured|analy[sz]ed|investigated|assessed|estimated|tested|performed)|(?:was|were) (?:measured|evaluated|assessed|calculated|analy[sz]ed|estimated) using|(?:was|were) (?:randomly )?assigned to|on the basis of|using a combination of)\b/i],
  ['Findings', /\b(?:(?:(?:our|these|the) (?:results|findings|data|analyses)|this (?:study|finding|result)) (?:also |further )?(?:show(?:s|ed)?|suggest(?:s|ed)?|indicat(?:e[sd]?)|reveal(?:s|ed)?|demonstrate[sd]?|confirm(?:s|ed)?|provide[sd]? evidence)(?: that| for)?|we (?:found|observed|showed|demonstrated|report|find|show) that|there was (?:a |no )?significant (?:difference|association|increase|decrease))\b/i],
  ['Comparison', /\b(?:in contrast to|compared (?:with|to)|in comparison (?:with|to)|(?:was|were|is|are) (?:significantly )?(?:higher|lower|greater|smaller) than|on the other hand|by contrast)\b/i],
  ['Interpretation', /\b(?:may be (?:due to|attributed to|explained by)|could be explained by|one possible explanation (?:is|for)|is consistent with|(?:is|was|were) (?:positively |negatively )?associated with|as a result of|can be attributed to)\b/i],
  ['Limitations', /\b(?:a (?:major |key )?limitation of (?:this|our) study|several limitations|should be interpreted with caution|we cannot rule out|it is important to note that)\b/i],
  ['Implications', /\b(?:future (?:work|research|studies) (?:should|could|will)|further (?:research|studies) (?:is|are) needed to|has important implications for|have important implications for|taken together|in conclusion|in summary|these findings (?:support|highlight|underscore))\b/i],
]
const slots={'Findings':'[finding]','Research gap':'[open question]',Methods:'[method or object]',Purpose:'[objective]','Prior work':'[prior finding]',Comparison:'[comparison]',Interpretation:'[explanation]',Implications:'[implication]',Limitations:'[limitation]'}
export function extractPattern(text){
  const body=text.trim().replace(/[.!?]+$/,'')
  for(const [category,re,a,b] of rules){
    const m=body.match(re)
    if(!m)continue
    if(a)return {category,phrase:m[1],pattern:m[1]+' '+a+', '+b+'.'}
    const left=body.slice(0,m.index).trim(), right=body.slice(m.index+m[0].length)
    const prefix=!left?'':/^(?:however|thus|therefore|nevertheless|moreover|furthermore|notably|in particular|by contrast|for example|in addition|overall|accordingly),$/i.test(left)?left+' ':left.endsWith(',')?'[context], ':'[subject] '
    const suffix=right.trim()?(right.startsWith(',')?', ':' ')+slots[category]:''
    return {category,phrase:m[0],pattern:prefix+m[0]+suffix+'.'}
  }
  return null
}

export function makeCloze({phrase='',context=''}){
  const text=(context||phrase).trim()
  const candidate=phrase.trim()
  const lower=text.toLowerCase(), search=candidate.toLowerCase()
  let start=search?lower.indexOf(search):-1
  const part=c=>!!c && /[\p{L}\p{N}]/u.test(c)
  while(start>=0 && ((part(candidate[0]) && part(text[start-1])) ||
        (part(candidate.at(-1)) && part(text[start+candidate.length])))){
    start=lower.indexOf(search,start+1)
  }

  if(candidate && start>=0 && candidate.length<text.replace(/[.!?]+$/,'').length){
    return {before:text.slice(0,start),answer:text.slice(start,start+candidate.length),after:text.slice(start+candidate.length)}
  }
  // Notes may contain a paraphrase or a full sentence rather than a literal excerpt.
  const base=start<0?candidate:text
  const signal=extractPattern(base)?.phrase
  const tokens=[...base.matchAll(/[\p{L}\p{N}]+(?:['-][\p{L}\p{N}]+)*/gu)]
  const token=tokens.sort((a,b)=>b[0].length-a[0].length)[0]
  const answer=signal||token?.[0]||base
  const pos=base.indexOf(answer)
  return {before:base.slice(0,pos),answer,after:base.slice(pos+answer.length),cue:start<0?text:''}
}
export function matchesAnswer(guess,answer){
  const norm=s=>s.normalize('NFKC').trim().replace(/\s+/g,' ').replace(/[’‘]/g,"'").replace(/[–—]/g,'-').toLowerCase()
  return norm(guess)===norm(answer)
}

// Reviews are scheduled with FSRS, the algorithm Anki uses: it estimates how long each card stays
// in memory (stability) and how hard it is, and brings it back just before it would be forgotten.
// Learning steps are left to the session, which brings missed cards back before it ends.
const engine=fsrs(generatorParameters({enable_fuzz:false,enable_short_term:false,maximum_interval:3650}))
const RATINGS={again:Rating.Again,hard:Rating.Hard,good:Rating.Good,easy:Rating.Easy}
function memory(card,now){
  if(card.fsrs)return {...card.fsrs,due:new Date(card.fsrs.due),last_review:card.fsrs.last_review!=null?new Date(card.fsrs.last_review):undefined}
  const fresh=createEmptyCard(new Date(now))
  if(!card.reviews)return fresh
  // Schedules from before FSRS: the last interval stands for how long the card is remembered.
  const days=Math.max(card.days||0,1),due=card.due||now
  return {...fresh,state:State.Review,stability:days,difficulty:5,reps:card.reviews,scheduled_days:days,last_review:new Date(due-days*864e5),due:new Date(due)}
}
export function schedule(card={},grade,now=Date.now()){
  const rating=RATINGS[grade]
  if(!rating)throw new Error('Unknown grade')
  const next=engine.next(memory(card,now),new Date(now),rating).card
  // Again brings the card back in ten minutes, so it is in today's review too.
  const again=grade==='again',due=again?now+600000:next.due.getTime()
  const days=again?0:next.scheduled_days
  const days0=card.days||0,run=card.streak??(days0>=5?2:days0>=2?1:0)
  return {days,due,reviews:(card.reviews||0)+1,streak:again?0:grade==='hard'?run:run+1,
    fsrs:{...next,due:next.due.getTime(),last_review:next.last_review?next.last_review.getTime():now}}
}
// How long until a rating brings the card back, for the rating buttons.
export function interval(card,grade,now=Date.now()){
  const ms=schedule(card,grade,now).due-now,days=Math.round(ms/864e5)
  return ms<36e5?Math.max(1,Math.round(ms/6e4))+'m':days<1?Math.round(ms/36e5)+'h':days<30?days+'d':days<365?Math.round(days/30)+'mo':(Math.round(days/36.5)/10)+'y'
}
export function dayKey(date=new Date()){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
}
export function recentDays(now=new Date(),count=7){
  return Array.from({length:count},(_,i)=>{
    const date=new Date(now)
    date.setDate(date.getDate()+i-count+1)
    return dayKey(date)
  })
}
// A word is five characters. Without enough typing there is no speed or accuracy to show.
export const speedOf=(hits,ms)=>hits&&ms>1000?Math.round(hits*12000/ms):null
export const accuracyOf=(hits,attempts)=>attempts?Math.round(1000*hits/attempts)/10:null
// Active typing time as hours, minutes and seconds, always with two digits each.
export const clock=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')
// Speed and accuracy for a glance while typing. Accuracy always has one decimal, and 100.0 means not a single slip.
export function glance(attempts,hits,ms){
  const accuracy=accuracyOf(hits,attempts)
  return {speed:speedOf(hits,ms)??'–',
    accuracy:accuracy==null?'–':(hits<attempts?Math.min(99.9,accuracy):100).toFixed(1)}
}
// The last seven days for the practice report, oldest first. "usual" is the six days before today,
// so that a comparison with today's typing does not include that typing.
export function week(read,now=new Date()){
  const days=recentDays(now).map(date=>{
    const {sentences=0,attempts=0,hits=0,ms=0}=read(date)||{}
    return {date,sentences,attempts,hits,ms,speed:speedOf(hits,ms),accuracy:accuracyOf(hits,attempts)}
  })
  const before=totals(days.slice(0,-1)),all=totals(days)
  return {days,sentences:all.sentences,ms:all.ms,usual:{speed:speedOf(before.hits,before.ms),accuracy:accuracyOf(before.hits,before.attempts)}}
}
// What the report leads with: the last seven days, and the seven before them to compare with.
// entries: the journal's saved patterns and sentences. Each new sentence written with a pattern is one of its uses.
export function progress(read,entries={},now=new Date()){
  const dates=recentDays(now,14),patterns=Object.values(entries).filter(e=>e?.kind==='pattern')
  const span=days=>{
    const sum={recalled:0,recallTried:0,heard:0,heardTried:0}
    for(const date of days){const d=read(date)||{};for(const k in sum)sum[k]+=d[k]||0}
    const uses=patterns.map(p=>(p.uses||[]).filter(u=>days.includes(dayKey(new Date(u.at)))).length).filter(Boolean)
    return {...sum,patterns:uses.length,sentences:uses.reduce((a,b)=>a+b,0),
      caught:sum.heardTried?Math.round(100*sum.heard/sum.heardTried):null}
  }
  return {saved:patterns.length,now:span(dates.slice(7)),before:span(dates.slice(0,7))}
}
export function totals(records){
  const result={sentences:0,attempts:0,hits:0,ms:0,cloze:0,correct:0,reviews:0}
  for(const record of records)for(const key of Object.keys(result))result[key]+=record?.[key]||0
  return result
}
// Letter-by-letter comparison of a typed answer, like Anki's typed-answer check.
// Returns the typed letters (ok or wrong) and the answer's letters (ok or missed), aligned by edit distance.
export function spellDiff(typed='',answer=''){
  const a=[...typed.trim()],b=[...answer],low=c=>c.toLowerCase()
  const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i?j?0:i:j))
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(low(a[i-1])===low(b[j-1])?0:1))
  const typedOut=[],answerOut=[]
  let i=a.length,j=b.length
  while(i||j){
    if(i&&j&&d[i][j]===d[i-1][j-1]+(low(a[i-1])===low(b[j-1])?0:1)){
      const ok=low(a[i-1])===low(b[j-1])
      typedOut.unshift({t:a[i-1],ok});answerOut.unshift({t:b[j-1],ok});i--;j--
    }else if(i&&d[i][j]===d[i-1][j]+1){typedOut.unshift({t:a[i-1],ok:false});i--}
    else{answerOut.unshift({t:b[j-1],ok:false});j--}
  }
  return {typed:typedOut,answer:answerOut}
}
