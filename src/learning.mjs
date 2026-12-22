// TypeWords practice-flow-config.ts step templates and seven-word loop adapted for local cards.
import {extractPattern,dayKey} from './study.mjs'
import {fingerprint} from './session.mjs'
export const modes={meet:'New word',recall:'Meaning',produce:'Recall the word',cloze:'Fill the blank',dictation:'Hear and spell',say:'Say it',spell:'Spell from definition',reverse:'Chinese cue',followWrite:'Copy'}
// Good reviews in a row. Older schedules have no streak; their interval tells how far the word got.
export const streakOf=state=>state?.streak??((state?.days||0)>=5?2:(state?.days||0)>=2?1:0)
// The card follows why the word is in the notebook and how well it is known, like Anki and Eudic:
// recognise a new word in its sentence first, produce it only once it is known, never type what is on screen.
// Card options (Settings → Words): which side is the front, and whether a known word is typed or flipped.
export function stepFor(card,{front='word',answer='type'}={}){
  if(card.spoken)return 'say'
  if(card.typed)return 'dictation'
  if(!card.state?.reviews)return 'meet'
  if(streakOf(card.state)>=2)return answer==='flip'?'produce':'cloze'
  if(front==='meaning')return 'produce'
  if(front==='both')return card.state.reviews%2?'produce':'recall'
  return 'recall'
}
export function wordFlow(cards,options){
  return cards.map(c=>{const step=stepFor(c,options);return {...c,step,id:c.id+':'+step}})
}
// New words are introduced a few a day, like Anki's new cards per day; reviews of known words are never held back.
export function dailyWords(items,now,left=Infinity){
  const list=due(items,now),out=[]
  let fresh=0
  for(const v of list){
    if(v.state?.reviews)out.push(v)
    else if(fresh<left){fresh++;out.push(v)}
  }
  return out
}
export function reviewFlow(cards,options){return wordFlow(cards,options)}
export function flow(cards,mode){
  return cards.map(card=>({...card,step:mode,id:card.id+':'+mode}))
}
export function sourceID(pdf,row){
  return pdf+'-'+(row.key||(row.page??'x'))+'-'+fingerprint(row.text)
}
export function passageKey(pdf,descriptor,signature){
  return [pdf,fingerprint(JSON.stringify(descriptor)),signature].join('/')
}
export function patternGroups(rows,query='',category='',section=''){
  const groups=new Map()
  for(const row of rows){
    const match=extractPattern(row.text)
    if(!match||category&&category!==match.category||section&&row.section!==section)continue
    const fields=[row.title,row.year,row.author,row.journal,row.text,match.pattern].join(' ').toLowerCase()
    if(!fields.includes(query.trim().toLowerCase()))continue
    const id=match.category+'|'+match.phrase.toLowerCase()
    if(!groups.has(id))groups.set(id,{...match,id,examples:[],papers:new Set()})
    const g=groups.get(id)
    g.examples.push(row)
    g.papers.add(row.pdf)
  }
  return [...groups.values()].sort((a,b)=>b.papers.size-a.papers.size||b.examples.length-a.examples.length)
}
const tokens=s=>s.toLowerCase().match(/[\p{L}\p{N}]+(?:['-][\p{L}]+)*/gu)||[]
export function compareDraft(original,template,draft){
  const words=tokens(draft),source=new Set(tokens(original))
  const cues=template.split(/\[[^\]]+\]/g).map(s=>tokens(s).join(' ')).filter(Boolean)
  const line=' '+words.join(' ')+' '
  let start=0
  const signals=cues.map(text=>{
    const pos=line.indexOf(' '+text+' ',start)
    if(pos>=0)start=pos+text.length+1
    return {text,found:pos>=0}
  })
  return {signals,words:words.length,added:[...new Set(words.filter(t=>!source.has(t)))],same:tokens(original).join(' ')===words.join(' ')}
}
export function streak(read,now=new Date()){
  const date=new Date(now)
  let count=0
  for(let i=0;i<3660;i++){
    const d=read(dayKey(date))||{}
    if(d.sentences||d.cloze||d.reviews||d.imitation||d.cards)count++
    else if(i)break
    date.setDate(date.getDate()-1)
  }
  return count
}
export function due(items,now=Date.now()){
  return items.filter(c=>!c.state?.due||c.state.due<=now).sort((a,b)=>(a.state?.due||0)-(b.state?.due||0))
}
