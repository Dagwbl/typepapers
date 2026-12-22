// Compares what the computer's dictation wrote with the sentence on the page.
// Dictation rewrites its text while it listens, so the whole text is compared again every time.

const digits='zero one two three four five six seven eight nine ten eleven twelve'.split(' ')
const short=new Set('fig figs eq eqs ref refs no vs al ca approx resp etc eg ie wt vol min max'.split(' '))
const units=new Set('mm cm km nm μm um kg mg g ml l s h hr hz khz mhz ghz pa kpa mpa gpa kn mn wh kwh mw kw °c k'.split(' '))

function spelling(word){
  if(word.length<5)return digits[word]||word
  return word.replace(/our(?=$|s$|ed$|ing$)/,'or').replace(/([bt])re(s?)$/,'$1er$2')
    .replace(/is(e|ed|es|ing|ation|ations)$/,'iz$1').replace(/ys(e|ed|es|ing)$/,'yz$1')
}
// Text as bare lower-case words. Case, punctuation, accents and hyphens never count.
export function tokens(text){
  return text.normalize('NFKD').toLowerCase().replace(/\p{M}|['’]/gu,'').replace(/%/g,' percent ')
    .split(/(?<!\d)\.|\.(?!\d)|[^\p{L}\p{N}.]+/u).filter(Boolean).map(spelling)
}
// Numbers, units, symbols and abbreviations can be written in many ways, so they never hold you up.
export function flexible(word){
  const bare=word.replace(/^[^\p{L}\p{N}°]+|[^\p{L}\p{N}°]+$/gu,'')
  return /[^\p{L}'’.\-‐‑–—/]/u.test(bare)||/\p{L}\.\p{L}/u.test(bare)||/\p{Lu}.*\p{Lu}/u.test(bare)||/[Ͱ-Ͽ]/.test(bare)
    ||short.has(bare.toLowerCase())||units.has(bare.toLowerCase())||bare.length===1&&!/[ai]/i.test(bare)||!bare
}
function distance(a,b){
  let row=Array.from({length:b.length+1},(_,i)=>i)
  for(let i=1;i<=a.length;i++){
    let corner=row[0]
    row[0]=i
    for(let j=1;j<=b.length;j++){
      const above=row[j]
      row[j]=Math.min(above+1,row[j-1]+1,corner+(a[i-1]!==b[j-1]))
      corner=above
    }
  }
  return row[b.length]
}
// Dictation often misspells long technical words. A different ending is a different word: increase, increased.
export function sounds(a,b){
  if(a===b)return true
  if(Math.min(a.length,b.length)<8||a.slice(-2)!==b.slice(-2)||a[0]!==b[0])return false
  return distance(a,b)<=Math.max(a.length,b.length)*.25
}
// How many words on each side make one match: "trade off" and "tradeoff" are the same.
const JOINS=[[1,1],[1,2],[2,1],[1,3],[3,1]]
const LEAP=.3   // leaving words out costs a little, so one stray "of" cannot jump to the end

// The best way to lay `heard` along `wanted`, using as little of `heard` as possible.
function align(wanted,heard,costs){
  const score=[],from=[]
  let best=0,end=[0,0]
  for(let i=0;i<=wanted.length;i++){
    score.push([]);from.push([])
    for(let j=0;j<=heard.length;j++){
      let top=i||j?-Infinity:0,back=null
      if(j&&score[i][j-1]>top){top=score[i][j-1];back=[0,1]}
      if(i&&score[i-1][j]-costs[i-1]>top){top=score[i-1][j]-costs[i-1];back=[1,0]}
      for(const [a,b] of JOINS){
        if(a>i||b>j)continue
        const x=wanted.slice(i-a,i).join(''),y=heard.slice(j-b,j).join('')
        if(!(a+b===2?sounds(x,y):x===y))continue
        if(score[i-a][j-b]+a>top){top=score[i-a][j-b]+a;back=[a,b,true]}
      }
      score[i][j]=top;from[i][j]=back
      if(top>best+1e-9||top>best-1e-9&&best&&j<end[1]){best=top;end=[i,j]}
    }
  }
  const found=[]
  let [i,j]=end
  while(from[i][j]){
    const [a,b,match]=from[i][j]
    if(match)for(let k=1;k<=a;k++)found.push(i-k)
    i-=a;j-=b
  }
  return {found,used:end[1]}
}
// words: [{word, auto}] as shown on the page; auto words are filled in by the skip rules.
// heard: tokens() of what was said. Words missed on the way can be said again afterwards.
// Returns the state of each word ('said', 'missed' or ''), the word to say next and the counts.
export function listen(words,heard){
  const wanted=words.flatMap((w,i)=>w.auto?[]:tokens(w.word).map(text=>({text,i})))
  const free=words.map(w=>w.auto||flexible(w.word))
  const got=new Set()
  let reach=-1,rest=heard
  while(rest.length){
    const left=wanted.map((_,k)=>k).filter(k=>!got.has(k))
    const {found,used}=align(left.map(k=>wanted[k].text),rest,left.map(k=>k<reach||free[wanted[k].i]?0:LEAP))
    if(!found.length)break
    for(const f of found){got.add(left[f]);reach=Math.max(reach,left[f])}
    rest=rest.slice(used)
  }
  const last=reach<0?-1:wanted[reach].i
  const full=words.map(()=>true)
  wanted.forEach((t,k)=>{if(!got.has(k))full[t.i]=false})
  const needed=words.flatMap((w,i)=>free[i]?[]:[i])
  const complete=needed.length?needed.every(i=>full[i]):heard.length>0
  // A word is missed only when a later word has been heard.
  const states=words.map((w,i)=>complete||i<=last&&(full[i]||free[i])?'said':i<last?'missed':'')
  const next=states.findIndex((s,i)=>!s&&i>=last&&!words[i].auto)
  return {states,next,said:needed.filter(i=>full[i]).length,total:needed.length,complete}
}
