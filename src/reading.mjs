// Reading check: a paper in parts short enough to hold in mind, and the answers written from memory.
import {fingerprint} from './session.mjs'
const PART=300  // words in one part; a section up to half as long again stays whole
const PACE=150  // words a minute for careful reading in a second language
export const wordCount=text=>text.trim().split(/\s+/).filter(Boolean).length
const wordsIn=rows=>rows.reduce((n,r)=>n+wordCount(r.text),0)

export function paragraphsOf(rows){
  const out=[]
  for(const row of rows){
    const last=out.at(-1)
    if(last&&row.para!=null&&last[0].para===row.para)last.push(row)
    else out.push([row])
  }
  return out
}
function split(rows){
  const total=wordsIn(rows),count=Math.max(1,Math.round(total/PART))
  if(count===1)return [rows]
  // Parts end between paragraphs. Only a paragraph too long for one part is cut between its sentences.
  const units=paragraphsOf(rows).flatMap(p=>wordsIn(p)>PART*1.5?p.map(r=>[r]):[p])
  const out=[[]]
  let before=0
  for(const unit of units){
    const words=wordsIn(unit)
    if(out.at(-1).length&&out.length<count&&before+words/2>total/count*out.length)out.push([])
    out.at(-1).push(...unit)
    before+=words
  }
  return out
}
export function readingParts(sections){
  return sections.flatMap(s=>{
    const name=[s.number,s.name].filter(Boolean).join(' '),parts=split(s.rows)
    return parts.map((rows,i)=>{
      const words=wordsIn(rows)
      return {name:parts.length>1?name+' · part '+(i+1)+' of '+parts.length:name,rows,words,minutes:Math.max(1,Math.round(words/PACE))}
    })
  })
}
// The part that holds a sentence. A highlight may be only a piece of its sentence.
export function partOf(parts,row){
  if(!row)return 0
  const find=test=>parts.findIndex(p=>p.rows.some(test))
  const exact=find(r=>r===row),same=exact<0?find(r=>r.text===row.text):exact
  return Math.max(0,same<0?find(r=>r.text.includes(row.text)):same)
}

// Answers live beside the saved sentences in the learning journal, marked with their kind.
export const readingID=(pdf,part)=>pdf+'-'+fingerprint(part.rows.map(r=>r.text).join('\n'))+'-reading'
export const RATINGS=[['yes','Got it'],['partly','Partly'],['no','Missed it']]
export function readingEntry(pdf,title,part,prior,now=Date.now()){
  const {page,key,label}=part.rows[0]
  return {tries:[],created:now,...prior,kind:'reading',id:readingID(pdf,part),name:part.name,words:part.words,source:{pdf,title,page,key,label},updated:now}
}
// first is what was remembered; answer is the same text after correcting it against the paper.
export function addTry(entry,{first,answer,rating},now=Date.now()){
  const {draft,...rest}=entry,clean=t=>t.trim()
  return {...rest,tries:[...entry.tries,{at:now,first:clean(first),answer:clean(answer)||clean(first),rating}],updated:now}
}
