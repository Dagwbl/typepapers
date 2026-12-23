// Turns the grammar model's version of a sentence into changes that are safe to suggest.
// The model writes the whole sentence again and may swap a technical word, a number or a symbol.
// So only grammar passes: small words, and other forms of a word that is already there.
const small=new Set(`a an the of to in on at for by with into about as than from and but that which what who is are was were be been being am
has have had do does did this these those it its there much many more most each other another so how`.split(/\s+/))
const ENDINGS=new Set(['','s','es','ed','d','ing','er','r','est','st','e','y','ies','ied','ier','ly','n','en'])
const token=/[\p{L}\p{N}]+(?:['’‐‑-][\p{L}\p{N}]+)*|[^\s\p{L}\p{N}]/gu
const split=text=>[...text.matchAll(token)].map(m=>({text:m[0],key:m[0].toLowerCase().replace(/’/g,"'"),at:m.index,end:m.index+m[0].length}))
const isWord=t=>/[\p{L}\p{N}]/u.test(t.key)

// decrease, decreased; crack, cracks; weak, weaker. Not stope, stop, and not porosity, possibility.
export function sameWord(a,b){
  let n=0
  while(n<a.length&&n<b.length&&a[n]===b[n])n++
  if(n<2||/[\d'‐‑-]/.test(a+b))return false
  const ends=[a,b].map(w=>{const end=w.slice(n);return end[0]===a[n-1]&&/[^aeiou]/.test(end[0])&&end.length>1?end.slice(1):end})
  return ends.every(e=>ENDINGS.has(e))&&!(ends.includes('')&&ends.includes('e'))
}
// The longest run of equal words decides what belongs together.
function changes(a,b){
  const w=b.length+1,run=new Uint16Array((a.length+1)*w)
  for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)
    run[i*w+j]=a[i].key===b[j].key?run[(i+1)*w+j+1]+1:Math.max(run[(i+1)*w+j],run[i*w+j+1])
  const out=[]
  let i=0,j=0,open=null
  while(i<a.length||j<b.length){
    if(i<a.length&&j<b.length&&a[i].key===b[j].key){
      open=null
      // A new first word leaves the old one in the middle, and the other way round.
      out.push({same:true,old:[a[i++]],now:[b[j++]]})
      continue
    }
    if(!open)out.push(open={old:[],now:[]})
    if(j>=b.length||i<a.length&&run[(i+1)*w+j]>=run[i*w+j+1])open.old.push(a[i++])
    else open.now.push(b[j++])
  }
  return out
}
function safe({old,now},before,after){
  if(![...old,...now].every(isWord))return false
  const rest=list=>list.filter(t=>!small.has(t.key)),was=rest(old),is=rest(now)
  if(was.length!==is.length||!was.every((t,i)=>t.key===is[i].key||sameWord(t.key,is[i].key)))return false
  // "The data were" is right in papers, and "a few" says more than "few".
  if(before?.key==='data'&&old.every(t=>['are','were','have'].includes(t.key)))return false
  if(!old.length&&['few','little'].includes(after?.key))return false
  // "increased by 18%" and "increased to 18%" are different results.
  return !(was.length===0&&old.length&&now.length&&[before,after].some(t=>/\d/.test(t?.key)))
}
// Parts of the sentence in order: {text} stays, {old, now} is a change. Null when there is nothing to suggest.
export function corrections(text,fixed){
  const a=split(text),list=changes(a,split(fixed)),parts=[]
  let at=0,found=false
  const push=part=>{const last=parts.at(-1);if(part.old==null&&last&&last.old==null)last.text+=part.text;else if(part.old!=null||part.text)parts.push(part)}
  list.forEach((c,n)=>{
    const first=!parts.some(p=>p.text?.trim()||p.now),from=c.old[0]?.at??at,to=c.old.at(-1)?.end??at
    const now=c.same?c.old[0].text:c.now.map(t=>t.text).join(' ')
    if(c.same||!safe(c,list[n-1]?.old.at(-1),list[n+1]?.old[0])){
      // Only the first word can change its capital, after a word before it went or came.
      const word=c.same&&n&&list.slice(0,n).every(x=>!x.same)?c.now[0].text:null
      if(word&&word!==now&&parts.some(p=>p.old!=null))return push({text:text.slice(at,from)}),push({old:now,now:word}),at=to
      if(to>at)push({text:text.slice(at,to)});at=to
      return
    }
    found=true
    if(!c.old.length)push({text:first?'':' '}),push({old:'',now}),first&&push({text:' '})
    else if(now)push({text:text.slice(at,from)}),push({old:text.slice(from,to),now})
    else push({text:text.slice(at,from)}),push({old:text.slice(from,to),now:''})
    at=to
  })
  if(at<text.length)push({text:text.slice(at)})
  return found?parts:null
}
export const corrected=parts=>parts.map(p=>p.old==null?p.text:p.now).join('').replace(/ {2,}/g,' ').replace(/ ([.,;:!?])/g,'$1').trim()
