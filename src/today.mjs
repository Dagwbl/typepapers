// What to practice today: one small task of about five minutes, and more for those who want it.
// A task is ticked off by the day's counters, so it also counts when it was started from somewhere else.
import {dayKey} from './study.mjs'

// goal: how often the counter has to go up in one day. note: what happens in the task.
export const STEPS={
  read:{title:'Find the main point of one part',note:'Read it, then write its main point from memory.',counter:'readings',goal:1,minutes:5},
  type:{title:'Catch 3 sentences by ear',note:'Listen, and type what you hear.',counter:'dictated',goal:3,minutes:4},
  first:{title:'Write one sentence for your own work',note:'Then see how authors say it, and improve yours.',counter:'written',goal:1,minutes:5},
  say:{title:'Say 3 sentences from memory',note:'Hear each one, then say it without looking.',counter:'said',goal:3,minutes:3},
  use:{title:'Use one of your patterns',note:'Write a new sentence with it.',counter:'used',goal:1,minutes:3},
  pattern:{title:'Use a pattern that came back',note:'Write a new sentence with it.',counter:'used',goal:1,minutes:3},
  hear:{title:'Listen to the next part without looking at the screen',counter:'listened',goal:1,minutes:3},
  talk:{title:'Give a short talk in 3 rounds, each time shorter',counter:'talks',goal:3,minutes:7}
}
// main: the task of the day. more: what fits after it.
export const SKILLS=[
  {id:'read',day:'Mon',name:'Read',main:'read',more:[]},
  {id:'listen',day:'Tue',name:'Listen',main:'type',more:['hear']},
  {id:'write',day:'Wed',name:'Write',main:'first',more:[]},
  {id:'speak',day:'Thu',name:'Speak',main:'say',more:['talk']},
  {id:'use',day:'Fri',name:'Use',main:'use',more:[]}
]
const did=(record,id)=>(record?.[STEPS[id].counter]||0)>=STEPS[id].goal

// The skills finished since Monday. read(date) gives the counters of a day.
export function doneThisWeek(read,now=new Date()){
  const back=(now.getDay()+6)%7,done=new Set()
  for(let i=back;i>=0;i--){
    const record=read(dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-i)))
    for(const s of SKILLS)if(did(record,s.main))done.add(s.id)
  }
  return done
}
// Monday to Friday each have their skill. The weekend offers the first one that was missed, or nothing.
export function skillFor(now,done){
  const day=now.getDay()
  return day>=1&&day<=5?SKILLS[day-1].id:SKILLS.find(s=>!done.has(s.id))?.id||null
}

// The task for one skill, and what can follow it. record: today's counters. due: cards in the next review.
// patternsDue, patternsSaved: how many patterns there are. Without a skill, the cards are the task.
export function planFor(skill,{record={},due=0,cards=10,patternsDue=0,patternsSaved=0}){
  const step=id=>{
    const {counter,goal}=STEPS[id],n=Math.min(goal,record[counter]||0)
    return {id,...STEPS[id],n,done:n>=goal}
  }
  const reviewed=record.reviewed||0
  const review=due||reviewed?{id:'review',title:due?'Review '+due+(due===1?' card':' cards'):'Review your cards',note:'They are due today.',n:0,goal:1,
    done:reviewed>0&&(!due||reviewed>=cards),minutes:Math.max(1,Math.round(due*.3))}:null
  const chosen=SKILLS.find(s=>s.id===skill)
  if(!chosen)return {main:review,more:[]}
  // Without a saved pattern there is nothing to use yet, so the day begins with writing.
  const main=step(chosen.main==='use'&&!patternsSaved&&!record.used?'first':chosen.main)
  const back=main.id!=='use'&&(patternsDue||record.used)
  return {main,more:[review,back&&step('pattern'),...chosen.more.map(step)].filter(Boolean)}
}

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
