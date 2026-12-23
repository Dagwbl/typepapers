// A pattern is the frame of a sentence: some of its words stay, and the ideas between them become blanks.
// "While [A] improves [B], it comes at the cost of [C]." The reader chooses which words stay.
import {simple,citations,visibleWords} from './academic.mjs'
import {everyday} from './keywords.mjs'
import {extractPattern,schedule} from './study.mjs'
import {tokens,listen} from './speaking.mjs'

// Words that carry an argument rather than a subject, besides the common words of English.
const frame=new Set(`although despite whereas however therefore thus moreover furthermore nevertheless nonetheless consequently accordingly hence instead
rather unlike because since unless whether regardless compared comparison contrast relative respect terms addition particular particularly especially namely
cost expense account accounts absence presence basis degree extent role effect effects influence impact relationship balance trade-off tradeoff range
report reported reports examine examined examines investigate investigated investigates explore explored assess assessed evaluate evaluated determine determined
suggest suggests suggested indicate indicates indicated demonstrate demonstrates demonstrated reveal reveals revealed confirm confirms confirmed observe observed
attributed due owing associated correlated consistent agreement line remain remains remained poorly understood unclear unknown limited lack little scarce
widely commonly increasingly mainly primarily largely partly considerably significantly significant slightly substantially gradually steadily rapidly
offer offers offered provide provides provided require requires required reduce reduces reduced improve improves improved increase increases increased
decrease decreases decreased enhance enhances enhanced affect affects affected depend depends lead leads led cause causes caused allow allows allowed
enable enables enabled maintain ensure achieve achieved become becomes became behave behaves come comes gave gives examining keep keeps kept still
aim aims aimed objective purpose address addresses attempt propose proposed present presents presented consider considered expected known
future further previous prior recent earlier existing current research literature evidence gap need needed necessary potential important findings
could would might should must cannot allows using used based according per about approximately roughly nearly
he she him her his us your you it's i my me there here how why where who if than then so not no nor`.split(/\s+/))
const bare=word=>word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'').replace(/[‐‑]/g,'-').toLowerCase()
const framing=word=>{const b=bare(word);return simple.has(b)||everyday.has(b)||frame.has(b)}
const LINKS=new Set('of and or in on for with to from between'.split(' '))
const ARTICLES=new Set('a an the this these their its our'.split(' '))

export const wordsOf=text=>visibleWords(text,citations(text))

// A first guess at the words that stay. A click on a word corrects it.
export function suggestKeep(text,signal=extractPattern(text)?.phrase){
  const words=wordsOf(text),keep=words.map(w=>framing(w.word))
  // The signal of the sentence always stays: "at the expense of", "few studies have examined".
  const at=signal?text.indexOf(signal):-1
  const fixed=words.map(w=>at>=0&&w.start<at+signal.length&&w.end>at)
  fixed.forEach((yes,i)=>{if(yes)keep[i]=true})
  const ends=i=>/[.,;:!?)]$/.test(words[i].word)
  const guess=[...keep]
  for(let i=0;i<words.length-1;i++){
    if(!keep[i]||fixed[i]||ends(i)||keep[i+1])continue
    // "the strength of concrete" is one idea, and so is "the mortar".
    if(ARTICLES.has(bare(words[i].word))||i&&!keep[i-1]&&!ends(i-1)&&LINKS.has(bare(words[i].word)))guess[i]=false
  }
  // "the strength of the concrete": the article joined, so the link before it joins too.
  for(let i=words.length-2;i>0;i--)
    if(guess[i]&&!fixed[i]&&!ends(i)&&!ends(i-1)&&!guess[i-1]&&!guess[i+1]&&LINKS.has(bare(words[i].word)))guess[i]=false
  const chosen=guess.some(Boolean)?guess:keep
  return chosen.flatMap((yes,i)=>yes?[i]:[])
}

// Whether the guess is worth showing without being asked: it says more than "[A] to high [B]."
export function telling(text,keep){
  const words=wordsOf(text)
  return !!extractPattern(text)||keep.length>1&&keep.some(i=>frame.has(bare(words[i].word)))
}

const letter=n=>String.fromCharCode(65+n%26)+(n>25?Math.floor(n/26):'')
// The sentence as pieces that stay and blanks, in order. A comma or full stop belongs to the frame,
// so a blank keeps the marks around it and ends where a mark separates two ideas.
export function pieces(text,keep){
  const chosen=new Set(keep),out=[]
  let n=0
  wordsOf(text).forEach((w,i)=>{
    const stays=chosen.has(i),last=out.at(-1)
    const [,open,core,close]=w.word.match(/^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}%°]*)$/su)
    // A full stop left alone where a citation was hidden still ends the piece before it.
    if(!core&&last){last.ids.push(i);last.close+=open+close;last.space=w.nextSpace;return}
    if(last&&last.stays===stays&&!(!stays&&(last.close||open))){
      last.ids.push(i)
      last.text+=(last.close||'')+(last.space?' ':'')+open+core
      last.close=close;last.space=w.nextSpace
    }else out.push({stays,ids:[i],open,text:core,close,space:w.nextSpace,...(stays?{}:{letter:letter(n++)})})
  })
  return out
}
export function template(text,keep){
  return pieces(text,keep).map(p=>p.open+(p.stays?p.text:'['+p.letter+']')+p.close+(p.space?' ':'')).join('').trim()
}
// A pattern to practice needs something to remember and something to say.
export const usable=list=>list.some(p=>p.stays&&tokens(p.text).length)&&list.some(p=>!p.stays)

const same=(a,b)=>a.length===b.length&&a.every((w,i)=>w===b[i])
// The wording must be the paper's own, but case, punctuation and British or American spelling never count.
export const rightPiece=(guess,piece)=>same(tokens(guess),tokens(piece.text))

// Which pieces were said, when the whole sentence is spoken from memory.
// caught counts how often each word was heard, because the recognizer may change its mind; twice is enough.
export function saidPieces(text,list,said,caught={}){
  const {states,heard}=listen(wordsOf(text).map((w,i)=>({word:w.word,got:caught[i]>1})),tokens(said))
  return {heard,pieces:list.map(p=>p.stays&&p.ids.every(i=>states[i]==='said'))}
}

// The pieces of a saved pattern found in the reader's own sentence, in order.
export function usedPieces(pattern,draft){
  const words=tokens(draft)
  let from=0
  return pattern.split(/\[[^\]]*\]/).map(s=>s.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}%]+$/gu,'')).filter(s=>tokens(s).length).map(text=>{
    const want=tokens(text)
    for(let i=from;i+want.length<=words.length;i++)if(want.every((w,k)=>w===words[i+k])){from=i+want.length;return {text,used:true}}
    return {text,used:false}
  })
}
export const copied=(text,draft)=>same(tokens(wordsOf(text).map(w=>w.word).join(' ')),tokens(draft))

// Saved patterns live beside the saved sentences in the learning journal, marked with their kind.
export const patternID=id=>id+'-pattern'
export const isPattern=entry=>entry?.kind==='pattern'
export function patternEntry(source,keep,prior,now=Date.now()){
  const {id,text,title,pdf,page,key,label,section}=source
  return {uses:[],created:now,...prior,kind:'pattern',id:patternID(id),source:{id,text,title,pdf,page,key,label,section},keep:[...keep],
    pattern:template(text,keep),category:extractPattern(text)?.category||'',updated:now}
}
// first: the reader's own wording before seeing how authors say it.
const tidy=text=>text.trim().replace(/\s+/g,' ')
export const hasUse=(entry,text)=>entry.uses.some(u=>u.text===tidy(text))
export function addUse(entry,text,spoken,now=Date.now(),first=''){
  const clean=tidy(text),before=tidy(first)
  if(hasUse(entry,clean))return entry
  return {...entry,uses:[...entry.uses,{text:clean,at:now,...(spoken?{spoken:true}:{}),...(before&&before!==clean?{first:before}:{})}],updated:now}
}

// A saved pattern comes back two days later, and then whenever it would soon be forgotten (FSRS, as for words).
const DAY=864e5
export const patternDue=entry=>entry.state?.due??entry.created+2*DAY
export const duePatterns=(entries,now=Date.now())=>entries.filter(e=>patternDue(e)<=now).sort((a,b)=>patternDue(a)-patternDue(b))
// The first try at rebuilding decides, not the ones after seeing the answer. A skipped rebuild was not remembered.
export const recallGrade=result=>!result||result.right*2<result.total?'again':result.right<result.total||result.hint?'hard':'good'
export function reviewed(entry,result,now=Date.now()){
  const state=schedule(entry.state,recallGrade(result),now)
  // The answer was seen and used a moment ago, so a forgotten pattern waits until tomorrow, not ten minutes.
  return {...entry,state:{...state,due:Math.max(state.due,now+DAY)}}
}
// Counted in calendar days, because that is how "tomorrow" is read.
export function comesBack(entry,now=Date.now()){
  const at=patternDue(entry),midnight=t=>new Date(t).setHours(0,0,0,0)
  if(at<=now)return 'now'
  const days=Math.round((midnight(at)-midnight(now))/DAY)
  return days<1?'later today':days===1?'tomorrow':days<60?'in '+days+' days':'in '+Math.round(days/30)+' months'
}

// Write first, then see how authors do it: what a sentence is for, in plain words.
export const PURPOSES=[
  ['Research gap','Say what is not known yet'],['Purpose','State the aim of your study'],['Motivation','Say why you did something'],
  ['Prior work','Report what others found'],['Methods','Describe what you did'],['Findings','Report a result'],
  ['Comparison','Compare two results'],['Contrast','Contrast two facts'],['Interpretation','Explain a result'],
  ['Condition','Say when it is true'],['Limitations','Admit a limit of your work'],['Implications','Say what follows from it'],
]
// Plain model sentences for a purpose that no paper has an example of.
export const GENERAL={
  'Research gap':['Little is known about how [A] affects [B].','It is still unclear whether [A] can [B].'],
  Purpose:['The aim of this study was to determine how [A] affects [B].','In this paper, we examine whether [A] can [B].'],
  Motivation:['To reduce the effect of [A], we [B].','We chose [A] because it [B].'],
  'Prior work':['Previous studies have shown that [A].','[A] reported that [B] increases with [C].'],
  Methods:['[A] was measured using [B].','Three samples were tested for each [A].'],
  Findings:['[A] increased by [B] when [C].','The results show that [A].'],
  Comparison:['[A] was [B] higher than that of [C].','Compared with [A], [B] showed a lower [C].'],
  Contrast:['Although [A], [B].','[A] increased, whereas [B] stayed almost the same.'],
  Interpretation:['This may be due to [A].','One possible explanation is that [A].'],
  Condition:['When [A] exceeds [B], [C].','This is true only if [A].'],
  Limitations:['One limitation of this study is that [A].','These results should be interpreted with caution because [A].'],
  Implications:['These findings suggest that [A] should be considered in [B].','Future work should examine [A].']
}
// More ways to say these things. They only find examples: they are too common to suggest as patterns while typing.
const ALSO=[
  ['Purpose',/\b(?:this|the present) (?:study|paper|work|research|review) (?:therefore |thus |also )?(?:investigate|examine|explore|evaluate|assesse|present|focuse|compare|propose|describe)[sd]\b/i],
  ['Contrast',/^(?:however|nevertheless|in contrast|conversely),|\bwhereas\b/i],
  ['Findings',/\b(?:increased|decreased|fell|dropped|rose|improved|declined) (?:\w+ly )?(?:by|with|as|from|when|at)\b/i],
  ['Interpretation',/\b(?:which|this) (?:suggests|indicates|implies) that\b|\b(?:is|was|were|are) (?:mainly |likely |probably )?due to\b/i],
  ['Methods',/\b(?:was|were) (?:then |first |\w+ly )?(?:measured|determined|tested|prepared|cast|cured|mixed|blended|heated|collected|recorded|used|added|analy[sz]ed|calculated|performed|conducted|replaced|selected|stored)\b/i]
]
function purposeOf(text){
  const match=extractPattern(text)
  if(match)return match
  for(const [category,re] of ALSO){const m=text.match(re);if(m)return {category,phrase:m[0]}}
  return null
}
// The rows that can serve as an example, each with its purpose and its pattern.
export const examplesIn=rows=>rows.flatMap(row=>{
  const match=purposeOf(row.text),length=row.text.split(/\s+/).length
  if(!match||length<7||length>45)return []
  const keep=suggestKeep(row.text,match.phrase)
  return usable(pieces(row.text,keep))?[{...row,purpose:match.category,phrase:match.phrase,keep,pattern:template(row.text,keep)}]:[]
})
// Examples with one purpose, one from each paper. Only when all papers were read may a paper speak twice, to reach three.
export function authorsOn(examples,purpose,all=true,most=5,least=3){
  const texts=new Set(),papers=new Set()
  const fits=examples.filter(r=>r.purpose===purpose&&!texts.has(r.text)&&texts.add(r.text))
  const first=fits.filter(r=>!papers.has(r.pdf)&&papers.add(r.pdf)).slice(0,most)
  return all?[...first,...fits.filter(r=>!first.includes(r)).slice(0,Math.max(0,least-first.length))]:first
}

// Sentences saved without an author's pattern. Nothing about them comes back for review.
export const OWN='own-sentences'
export const ownEntry=()=>({kind:'own',id:OWN,uses:[]})
