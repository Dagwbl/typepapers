// What to practice today: one skill a day over the same section, about 15 minutes, after what is due for review.
// A step is ticked off by the day's counters, so it also counts when it was started from somewhere else.
import {dayKey} from './study.mjs'

// goal: how often the counter has to go up in one day. page: the step happens on the practice page, not in the workspace.
export const STEPS={
  read:{title:'Read a section, then write its main point from memory',counter:'readings',goal:1,minutes:10},
  hear:{title:'Listen to the next part without looking at the screen',counter:'listened',goal:1,minutes:3,page:true},
  type:{title:'Type the same part by ear, 5 sentences',counter:'dictated',goal:5,minutes:7,page:true},
  first:{title:'Write one sentence, then see how authors say it',counter:'written',goal:1,minutes:8},
  say:{title:'Hear 3 sentences and say them from memory',counter:'said',goal:3,minutes:4,page:true},
  talk:{title:'Give a short talk in 3 rounds, each time shorter',counter:'talks',goal:3,minutes:7},
  use:{title:'Write new sentences with your saved patterns',counter:'used',goal:3,minutes:3}  // minutes for each sentence
}
// The last step is the one the skill is about: a day counts when it is finished.
// after: what helps next and happens outside the plugin.
export const SKILLS=[
  {id:'read',day:'Mon',name:'Read',steps:['read'],after:'Highlight the words you did not know in grey. They join your word notebook.'},
  {id:'listen',day:'Tue',name:'Listen',steps:['hear','type'],after:'Look at the words in red once more. Those are the ones to listen for.'},
  {id:'write',day:'Wed',name:'Write',steps:['first'],after:'Ask a colleague or an AI to check the grammar of your sentence.'},
  {id:'speak',day:'Thu',name:'Speak',steps:['say','talk'],after:'Give the talk once more and record it with your phone. Note one thing to fix.'},
  {id:'use',day:'Fri',name:'Use',steps:['use'],after:'Put one of your sentences into your manuscript, an email or your meeting notes.'}
]
const did=(record,id)=>(record?.[STEPS[id].counter]||0)>=STEPS[id].goal

// The skills finished since Monday. read(date) gives the counters of a day.
export function doneThisWeek(read,now=new Date()){
  const back=(now.getDay()+6)%7,done=new Set()
  for(let i=back;i>=0;i--){
    const record=read(dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-i)))
    for(const s of SKILLS)if(did(record,s.steps.at(-1)))done.add(s.id)
  }
  return done
}
// Monday to Friday each have their skill. The weekend offers the first one that was missed, or nothing.
export function skillFor(now,done){
  const day=now.getDay()
  return day>=1&&day<=5?SKILLS[day-1].id:SKILLS.find(s=>!done.has(s.id))?.id||null
}

// The steps for one skill. record: today's counters. due: cards in the next review. patterns: how many are saved and due.
export function stepsFor(skill,{record={},due=0,cards=10,patternsDue=0,patternsSaved=0}){
  const out=[],add=(id,step)=>{
    const n=Math.min(step.goal,record[step.counter]||0)
    out.push({id,...step,n,done:n>=step.goal})
  }
  const reviewed=record.reviewed||0
  if(due||reviewed)out.push({id:'review',title:'Review what is due',counter:'reviewed',n:reviewed,
    goal:due||reviewed,done:reviewed>0&&(!due||reviewed>=cards),minutes:Math.max(1,Math.round(due*.3))})
  // A pattern returns on its day, whatever the skill. One a day keeps the session short.
  if(skill!=='use'&&(patternsDue||record.used))add('pattern',{title:'Use a pattern that came back in a new sentence',counter:'used',goal:1,minutes:3})
  for(const id of SKILLS.find(s=>s.id===skill)?.steps||[]){
    if(id!=='use'){add(id,STEPS[id]);continue}
    const goal=Math.min(STEPS.use.goal,Math.max(patternsSaved,record.used||0))
    // Without a saved pattern there is nothing to use yet, so the day begins with finding one.
    if(goal)add('use',{...STEPS.use,goal,minutes:goal*STEPS.use.minutes})
    else add('first',STEPS.first)
  }
  return out
}
export const minutesFor=steps=>steps.filter(s=>!s.done).reduce((n,s)=>n+s.minutes,0)

// Friday: patterns that are due come first, then the ones used least, the newest of them first. One used today already comes last.
export function patternToUse(patterns,isDue,now=new Date()){
  const today=dayKey(now),again=p=>p.uses.some(u=>dayKey(new Date(u.at))===today)
  return [...patterns].sort((a,b)=>again(a)-again(b)||isDue(b)-isDue(a)||a.uses.length-b.uses.length||b.created-a.created)[0]||null
}

// Where listening ends: the end of the section, or about two minutes of speech. A short rest of a section
// is not enough to type afterwards, so then it goes on.
export function listeningEnd(rows,from){
  let words=0
  for(let i=from;i<rows.length;i++){
    words+=rows[i].text.split(/\s+/).length
    if(words>=300||i-from>=4&&rows[i+1]&&rows[i+1].sec!==rows[i].sec)return i
  }
  return rows.length-1
}
