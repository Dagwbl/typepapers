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
    if(match)for(let k=1;k<=a;k++)found.push({k:i-k,from:j-b,to:j})
    i-=a;j-=b
  }
  return {found,used:end[1]}
}
// Finds the words in what was said. Words missed on the way can be said again afterwards.
function locate(words,heard){
  const wanted=words.flatMap((w,i)=>w.auto?[]:tokens(w.word).map(text=>({text,i})))
  const free=words.map(w=>w.auto||flexible(w.word))
  const got=new Map()  // wanted token -> where in heard
  let reach=-1,start=0
  while(start<heard.length){
    const left=wanted.map((_,k)=>k).filter(k=>!got.has(k))
    const {found,used}=align(left.map(k=>wanted[k].text),heard.slice(start),left.map(k=>k<reach||free[wanted[k].i]?0:LEAP))
    if(!found.length)break
    for(const f of found){got.set(left[f.k],{from:start+f.from,to:start+f.to});reach=Math.max(reach,left[f.k])}
    start+=used
  }
  // Words after the last match that are not in the text at all: probably its next words, heard wrongly.
  const known=new Set(wanted.map(t=>t.text)),strange=heard.slice(Math.max(0,...[...got.values()].map(p=>p.to))).filter(t=>!known.has(t)).length
  const full=words.map(()=>true),spans=words.map(()=>[])
  wanted.forEach((t,k)=>got.has(k)?spans[t.i].push(got.get(k)):full[t.i]=false)
  // Words heard for sure before stay heard, even when the recognizer now writes them differently.
  words.forEach((w,i)=>{if(w.got)full[i]=true})
  return {words,free,full,spans,strange,last:Math.max(words.findLastIndex(w=>w.got),reach<0?-1:wanted[reach].i),any:heard.length>0}
}
// The words a up to b as one sentence.
function view({words,free,full,spans,strange,last,any},a,b){
  const ids=words.map((_,i)=>i).slice(a,b),needed=ids.filter(i=>!free[i])
  const complete=needed.length?needed.every(i=>full[i]):any&&last>=a
  // A word is missed only when a later word has been heard.
  const states=ids.map(i=>complete||i<=last&&(full[i]||free[i])?'said':i<last?'missed':'')
  const next=states.findIndex((s,k)=>!s&&k+a>=last&&!words[k+a].auto)
  const places=ids.flatMap(i=>spans[i]),said=needed.filter(i=>full[i]).length,left=needed.filter(i=>i>last).length
  return {states,next,heard:ids.map(i=>full[i]&&i<=last),said,total:needed.length,complete,
    // The voice has reached the end, although some words were missed or heard wrongly.
    ended:complete||said>0&&said*3>=needed.length&&strange*2>=left,
    lastWordPending:said>=2&&said===needed.length-1&&left===1,
    from:Math.min(...places.map(p=>p.from)),to:Math.max(0,...places.map(p=>p.to))}
}
// words: [{word, auto, got}] as shown on the page; auto words are filled in by the skip rules, got ones were heard before.
// heard: tokens() of what was said.
// Returns the state of each word ('said', 'missed' or ''), the word to say next and the counts.
export function listen(words,heard){return view(locate(words,heard),0,words.length)}

// Follows the voice from the current sentence into the ones after it.
// sentences: the current one first.
// move: how many sentences to go on, or 0 when only a pause can tell (current.ended); from: where in heard the next one begins;
// missed: the words left behind, or null when the sentence was hardly read at all.
export function follow(sentences,heard){
  const found=locate(sentences.flat(),heard)
  let a=0
  const views=sentences.map(s=>view(found,a,a+=s.length)),current=views[0]
  // Dictation may still join or split the last word, so the next sentence starts one word early.
  if(current.complete)return {current,move:1,from:Math.max(0,current.to-1),missed:[]}
  // A few words of a later sentence show that the reader has gone on.
  const move=views.findIndex((v,i)=>i&&v.said>=Math.min(3,Math.max(2,v.total)))
  if(move<0)return {current,move:0,from:Math.min(heard.length,...views.slice(1).filter(v=>v.to).map(v=>v.from)),missed:[]}
  return {current,move,from:views[move].from,
    missed:current.said*3>=current.total?current.states.flatMap((s,i)=>s==='missed'?[i]:[]):null}
}

// Whether dictation wrote the word or phrase anywhere in what was said (a review card).
export function heardWord(said,answer){
  const want=tokens(answer),got=tokens(said),whole=want.join('')
  if(!want.length)return false
  for(let i=0;i<got.length;i++){
    if(i+want.length<=got.length&&want.every((w,k)=>sounds(w,got[i+k])))return true
    // Dictation may split or join a word: "trade off" for "tradeoff".
    let joined=''
    for(let j=i;j<got.length&&joined.length<whole.length;j++){joined+=got[j];if(joined===whole)return true}
  }
  return false
}
