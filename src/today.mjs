// What to do today: one sentence for your own paper, about five minutes. The other practice is there for those who want more.
// A task is ticked off by the day's counters, so it also counts when it was started from somewhere else.
import {dayKey} from './study.mjs'

// goal: how often the counter has to go up in one day. note: what happens in the task.
export const STEPS={
  read:{title:'Find the main point of one part',note:'Read it, then write its main point from memory.',counter:'readings',goal:1,minutes:5},
  type:{title:'Catch 3 sentences by ear',note:'Listen, and type what you hear.',counter:'dictated',goal:3,minutes:4},
  first:{title:'Write one sentence for your paper',note:'Then see how authors say it, and improve yours.',counter:'written',goal:1,minutes:5},
  say:{title:'Say 3 sentences from memory',note:'Hear each one, then say it without looking.',counter:'said',goal:3,minutes:3},
  use:{title:'Use one of your patterns',note:'Write a new sentence with it.',counter:'used',goal:1,minutes:3},
  pattern:{title:'Use a pattern that came back',note:'Write a new sentence with it.',counter:'used',goal:1,minutes:3},
  hear:{title:'Listen to the next part without looking at the screen',counter:'listened',goal:1,minutes:3},
  talk:{title:'Give a short talk in 3 rounds, each time shorter',counter:'talks',goal:3,minutes:7}
}
const OTHERS=['type','say','read','hear','talk']

// main: the task to show. more: everything else. A pattern that came back is the task, because using it is writing too.
// Otherwise you write a sentence of your own. chosen: a step begun from the list, which is shown while it runs and once it is done.
// record: today's counters. due: cards in the next review. patternsDue, patternsSaved: how many patterns there are.
export function planFor({record={},due=0,cards=10,patternsDue=0,patternsSaved=0,chosen='',doing=''}){
  const step=id=>{
    const {counter,goal}=STEPS[id],n=Math.min(goal,record[counter]||0)
    return {id,...STEPS[id],n,done:n>=goal}
  }
  const reviewed=record.reviewed||0
  const review=due||reviewed?{id:'review',title:due?'Review '+due+(due===1?' card':' cards'):'Review your cards',note:'They are due today.',n:0,goal:1,
    done:reviewed>0&&(!due||reviewed>=cards),minutes:Math.max(1,Math.round(due*.3))}:null
  const pattern=patternsDue?'pattern':patternsSaved?'use':''
  const steps=[step('first'),pattern&&step(pattern),review,...OTHERS.map(step)].filter(Boolean)
  const find=id=>steps.find(s=>s.id===id)
  const begun=find(chosen==='pattern'?pattern:chosen)
  // Either way of writing a sentence is enough for the day.
  const main=begun&&(begun.done||doing===begun.id)?begun:record.written?find('first'):record.used&&pattern?find(pattern):patternsDue?find('pattern'):find('first')
  return {main,more:steps.filter(s=>s!==main)}
}

// The sentences written since Monday, the newest first.
export function weekSentences(uses,now=new Date()){
  const monday=+new Date(now.getFullYear(),now.getMonth(),now.getDate()-(now.getDay()+6)%7)
  return uses.filter(u=>u.at>=monday).sort((a,b)=>b.at-a.at).map(u=>u.text)
}

// The pattern to use: patterns that are due come first, then the ones used least, the newest of them first. One used today already comes last.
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
