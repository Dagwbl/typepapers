// A short talk to practice: every sentence is one point, with a few cue words to speak from.
import {suggestKeep,pieces,wordsOf} from './patterns.mjs'
import {tokens,sounds,heardWord} from './speaking.mjs'

export const isTalk=entry=>entry?.kind==='talk'
export const newTalk=(now=Date.now())=>({kind:'talk',id:'talk-'+now.toString(36),title:'',script:'',cues:{},rounds:[],created:now,updated:now})

// Cue words are the ideas of a sentence, so the first guess is what the pattern guess leaves blank.
// An idea that an earlier point already has says nothing new, so it is left out when there is another one.
export function suggestCues(text,earlier=[]){
  const frame=new Set(suggestKeep(text)),used=new Set(earlier.flatMap(tokens))
  const ideas=[]
  wordsOf(text).forEach((w,i)=>{
    const bare=w.word.replace(/[^\p{L}\p{N}%.-]+/gu,'')
    if(frame.has(i)||bare.length<3&&!/\d/.test(bare)||LIGHT.has(bare.toLowerCase()))return
    const last=ideas.at(-1)
    if(last&&last.ids.at(-1)===i-1&&!last.closed)last.ids.push(i)
    else ideas.push({ids:[i]})
    ideas.at(-1).closed=/[.,;:!?)]$/.test(w.word)
  })
  const words=wordsOf(text)
  const known=i=>tokens(words[i].word).every(t=>used.has(t))
  const cut=ideas.map(({ids})=>ids.slice(-2))  // "low thermal conductivity" is remembered by its last two words
  const fresh=ideas.map(({ids})=>{const at=ids.findIndex(i=>!known(i));return at<0?[]:ids.slice(at).slice(-2)}).filter(ids=>ids.length)
  const from=fresh.length?fresh:cut
  return (from.length>3?[from[0],from[Math.floor(from.length/2)],from.at(-1)]:from).flat()
}
const LIGHT=new Set('the and for with from into its our their this that these those are was were has have had been being very much also only just than then one two first we will next came come fell went got made took lowered raised measured tested test uses keep'.split(' '))

// The points of a script. Cues the reader chose are kept with the sentence, so editing another one never loses them.
export function points(script,cues,split){
  const out=[]
  for(const line of script.split(/\n+/))for(const text of split(line.trim())){
    if(!tokens(text).length)continue
    const keep=cues[text]||suggestCues(text,out.flatMap(p=>p.cues))
    out.push({text,keep,cues:pieces(text,keep).filter(p=>p.stays).map(p=>p.text)})
  }
  return out
}
// Which cues were heard. A talk uses its own words around them, and its own order.
// "Replaced the sand" and "one hundred percent" count for the cues "replaced sand" and "100%".
export function heardCues(list,said){
  const heard=numbers(tokens(said))
  return list.map(p=>p.cues.map(c=>near(heard,numbers(tokens(c)))||heardWord(said,c)))
}
const GAP=3  // small words that may stand between the words of one cue
function near(heard,cue){
  return cue.length>0&&heard.some((h,at)=>{
    if(!cue.some(c=>sameIdea(h,c)))return false
    const rest=heard.slice(at,at+cue.length+GAP)
    return cue.every(c=>{const i=rest.findIndex(r=>sameIdea(r,c));if(i<0)return false;rest.splice(i,1);return true})
  })
}
// In a free talk the ending of a word does not matter: cool, cools, cooled, cooling.
const stem=word=>word.length>4?word.replace(/(?:ings?|ed|es|s|e)$/,''):word
const sameIdea=(a,b)=>sounds(a,b)||stem(a).length>3&&stem(a)===stem(b)
const ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS='twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
const digit=word=>ONES.indexOf(word)>=0&&ONES.indexOf(word)<10
// Numbers said in words become digits, so "twenty eight" is 28 and "one point eight" is 1.8.
function numbers(words){
  const out=[]
  let value=null,room=0  // room: what may still be added, 9 after "twenty" and 99 after "hundred"
  const end=()=>{if(value!=null)out.push(String(value));value=null;room=0}
  words.forEach((w,i)=>{
    const one=ONES.indexOf(w),ten=TENS.indexOf(w),n=one>=0?one:ten>=0?(ten+2)*10:null
    if(n!=null){
      if(String(value).includes('.')&&digit(w)){value+=n;return}
      if(value!=null&&n&&n<=room)value+=n
      else{end();value=n}
      room=ten>=0?9:0
    }else if(w==='hundred'||w==='thousand'){
      value=(value??1)*(w==='hundred'?100:1000);room=w==='hundred'?99:999
    }else if(w==='and'&&room>=99&&[...ONES,...TENS].includes(words[i+1]))return
    else if(w==='point'&&value!=null&&digit(words[i+1])){value+='.';room=0}
    else{end();out.push(w)}
  })
  end()
  return out
}
export function pointState(cues){
  const yes=cues.filter(Boolean).length
  return !cues.length||yes===cues.length?'said':yes?'partly':'missed'
}
export const wordCount=text=>tokens(text).length

// The same talk three times in less time each round. A longer script gets longer rounds.
export const LENGTHS=[[180,120,60],[360,240,120]]
export const lengthFor=script=>wordCount(script)>300?LENGTHS[1]:LENGTHS[0]
export function roundResult({list,said,seconds,limit,pauses,now=Date.now()}){
  const states=heardCues(list,said).map(pointState),words=wordCount(said)
  return {at:now,limit,seconds:Math.round(seconds),words,pace:seconds>=5&&words?Math.round(words*60/seconds):null,
    pauses:pauses?pauses.length:null,longest:pauses?.length?Math.max(...pauses):null,
    said:states.filter(s=>s!=='missed').length,total:states.length}  // in your own words, one cue is enough
}
export const time=seconds=>(seconds<0?'−':'')+Math.floor(Math.abs(seconds)/60)+':'+String(Math.floor(Math.abs(seconds))%60).padStart(2,'0')
