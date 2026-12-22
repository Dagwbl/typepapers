// TypeWords practice-flow-config.ts step templates and seven-word loop adapted for local cards.
import {extractPattern,dayKey} from './study.mjs'
import {fingerprint} from './session.mjs'
export const modes={mixed:'Mixed',followWrite:'Copy',spell:'Spell from definition',dictation:'Dictation',reverse:'Chinese cue',cloze:'Context cloze',identify:'Self-test',say:'Say it'}
// A word kept because Speak missed it is practiced by saying it; the rest use the given step.
export function reviewFlow(cards,mode){
  return cards.flatMap(c=>flow([c],c.spoken?'say':mode))
}
export function flow(cards,mode){
  const out=[]
  const add=(card,step)=>out.push({...card,step,id:card.id+':'+step})
  if(mode!=='mixed')cards.forEach(c=>add(c,mode))
  else for(let i=0;i<cards.length;i+=7){
    const group=cards.slice(i,i+7)
    for(const step of ['followWrite','dictation','spell'])group.forEach(card=>add(card,step))
  }
  return out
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
