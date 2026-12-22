// The Type Papers section in Zotero's right sidebar. Zotero has no Vue there, so this file
// builds plain elements and uses Zotero's own CSS colors. addon/bootstrap.js loads the built copy
// (addon/content/sidebar.js) and passes in the data and the actions.
import {buildNotebook,isDue,view,GREY,THRESHOLD} from './notebook.mjs'
import {aggregate} from './academic.mjs'
import {week,dayKey,speedOf,accuracyOf} from './study.mjs'
import {streak} from './learning.mjs'

const SHOWN=8
const many=(n,word)=>n+' '+word+(n===1?'':'s')

// Everything the section shows for one paper.
// local and remote are progress records: this computer's, and the one from the synced Zotero note.
export function summarize({pdf,local,remote,point,marks=[],vocabulary=[],state=()=>null,settings={},read=()=>null,goals={},now=Date.now()}){
  const progress=[local,remote].filter(Boolean).sort((a,b)=>(b.updated||0)-(a.updated||0))[0]
  const total=progress?.sentences||0,typed=Math.min(total,progress?.typed||0)
  const entries=view(buildNotebook({typed:aggregate(vocabulary,state),marks,state,threshold:settings.notebookThreshold||THRESHOLD}),{paper:pdf,status:'active'})
  const words=entries.map(e=>{
    const own=e.sources.filter(s=>s.pdf===pdf),at=own.find(s=>s.type==='highlight')||own[0]
    return {key:e.key,text:e.text,kind:e.kind,comment:e.comment,errors:e.errors,marked:own.some(s=>s.type==='highlight'),
      due:isDue(e,now),state:e.state,page:at.page,annotation:at.annotation,label:at.label||(Number.isInteger(at.page)?String(at.page+1):'')}
  })
  const day=key=>read('day.'+key)||{},recent=week(day,new Date(now)),today=day(dayKey(new Date(now)))
  return {total,typed,percent:total?Math.floor(100*typed/total):0,last:typed?progress.updated||0:0,
    speed:point?speedOf(point.hits,point.elapsed):null,accuracy:point?accuracyOf(point.hits,point.attempts):null,
    words,due:words.filter(w=>w.due).length,color:settings.notebookColor||GREY,
    days:recent.days.map(d=>({date:d.date,sentences:d.sentences})),week:recent.sentences,
    minutes:Math.floor((today.ms||0)/60000),goal:goals.minutes||15,streak:streak(day,new Date(now))}
}

export function when(time,now=Date.now()){
  const start=t=>new Date(t).setHours(0,0,0,0)
  const days=Math.round((start(now)-start(time))/864e5)
  if(days<=0)return 'today'
  if(days===1)return 'yesterday'
  if(days<7)return days+' days ago'
  return 'on '+new Date(time).toLocaleDateString('en',{month:'short',day:'numeric',...(days>300&&{year:'numeric'})})
}

// Shown in the header while the section is collapsed.
export const headline=data=>[data.typed?data.percent+'% typed':'',data.words.length?many(data.words.length,'word'):''].filter(Boolean).join(' · ')

// The first meaning of a dictionary entry, short enough for one line: "vt. 减轻, 缓和\nvi. ..." gives "减轻, 缓和".
export function shortMeaning(entry){
  const line=(entry?.[1]||'').split('\n').find(l=>l&&!/^\[/.test(l))||(entry?.[1]||'').split('\n')[0]||''
  return line.replace(/^(?:\[[^\]]*\]|[a-z]+\.(?:\s*&\s*[a-z]+\.)*)\s*/i,'').split(/[,;，；]\s*/).filter(Boolean).slice(0,2).join('，')
}

// Asks the plugin's dictionary worker. A failure only leaves the meanings out.
export function dictionary(create){
  const known=new Map(),waiting=new Map()
  let worker=null,next=0,broken=false
  const stop=()=>{
    for(const done of waiting.values())done(null)
    waiting.clear()
    worker?.terminate()
    worker=null
  }
  return {
    stop,
    async lookup(words){
      const missing=words.filter(w=>!known.has(w))
      if(missing.length&&!broken){
        try{
          if(!worker){
            worker=create()
            worker.onmessage=({data})=>{waiting.get(data.id)?.(data.entries||null);waiting.delete(data.id)}
            worker.onerror=()=>{broken=true;stop()}
          }
          const entries=await new Promise(done=>{waiting.set(++next,done);worker.postMessage({id:next,words:missing})})
          entries?.forEach((entry,i)=>known.set(missing[i],entry))
        }catch{broken=true;stop()}
      }
      return new Map(words.map(w=>[w,known.get(w)||null]))
    }
  }
}

const CSS=`
.tp-side{display:flex;flex-direction:column;gap:12px;padding:4px 4px 8px;color:var(--fill-primary);font-size:inherit;line-height:1.4;
  --tp:light-dark(#456487,#46658a);--tp-ink:light-dark(#3f5d80,#9db7d6);--tp-red:light-dark(#b23a48,#f0929b)}
.tp-side *{box-sizing:border-box}
.tp-side p{margin:0}
.tp-side button{appearance:none;font:inherit;color:inherit;background:none;border:0;margin:0;padding:0;border-radius:5px;min-height:0;min-width:0;cursor:default}
.tp-side button:focus-visible{outline:2px solid var(--accent-blue);outline-offset:1px}
.tp-side .tp-row{display:flex;align-items:center;gap:8px}
.tp-side .tp-row>:first-child{flex:1;min-width:0}
.tp-side .tp-soft{color:var(--fill-secondary);font-size:.92em}
.tp-side .tp-title{font-weight:600}
.tp-side .tp-title span{font-weight:400;color:var(--fill-secondary);margin-inline-start:4px}
.tp-side button.tp-primary{background:var(--tp);color:#fff;padding:4px 12px;font-weight:600}
.tp-side button.tp-primary:hover{filter:brightness(1.1)}
.tp-side button.tp-link{color:var(--tp-ink);padding:2px 6px;margin-inline:-6px}
.tp-side button.tp-link:hover,.tp-side .tp-word:hover,.tp-side button.tp-known:hover{background:var(--fill-quinary)}
.tp-side .tp-bar{height:4px;border-radius:2px;background:var(--fill-quarternary);overflow:hidden;margin-block:6px 4px}
.tp-side .tp-bar div{height:100%;border-radius:2px;background:var(--tp-ink)}
.tp-side ul{list-style:none;margin:2px -4px 0;padding:0}
.tp-side li{display:flex;align-items:center;border-radius:5px}
.tp-side button.tp-word{flex:1;min-width:0;display:flex;align-items:baseline;gap:8px;padding:3px 4px;text-align:start}
.tp-side .tp-dot{flex:none;width:8px;height:8px;border-radius:50%;align-self:center}
.tp-side .tp-dot.typed{background:none;border:1.5px solid var(--tp-red)}
.tp-side .tp-word b{flex:0 1 auto;font-weight:500;max-width:65%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tp-side .tp-word span{flex:1;min-width:0;color:var(--fill-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tp-side button.tp-known{flex:none;padding:2px 6px;opacity:0;color:var(--fill-secondary);font-size:.92em}
.tp-side li:hover .tp-known,.tp-side .tp-known:focus-visible,.tp-side li.done .tp-known{opacity:1}
.tp-side li.done .tp-word{opacity:.5;text-decoration:line-through}
.tp-side .tp-part+.tp-part{border-top:1px solid var(--fill-quinary);padding-top:10px}
.tp-side .tp-days{flex:none;display:flex;align-items:flex-end;gap:3px;height:24px}
.tp-side .tp-days i{width:7px;min-height:2px;border-radius:1.5px;background:var(--fill-quarternary)}
.tp-side .tp-days i.on{background:var(--fill-tertiary)}
.tp-side .tp-days i.on:last-child{background:var(--tp-ink)}
`

// panel keeps {expanded} between repaints. meanings: Map of word to dictionary entry.
// act: {practice, report, review, notebook, open(word), known(word,done)}
export function draw(doc,body,data,meanings,panel,act){
  const el=(tag,props={},...children)=>{
    const node=doc.createElementNS('http://www.w3.org/1999/xhtml',tag)
    for(const [k,v] of Object.entries(props)){
      if(k==='class')node.className=v
      else if(k==='style')node.style.cssText=v
      else if(k.startsWith('on'))node.addEventListener(k.slice(2),v)
      else if(v!=null)node.setAttribute(k,v)
    }
    node.append(...children.filter(c=>c!=null&&c!==''))
    return node
  }
  const button=(label,cls,run,props={})=>el('button',{type:'button',class:cls,onclick:run,...props},label)
  const redraw=()=>draw(doc,body,data,meanings,panel,act)

  const done=data.total>0&&data.typed>=data.total
  const facts=[data.speed&&data.speed+' WPM',data.accuracy&&data.accuracy+'% accuracy',data.last&&'typed '+when(data.last)].filter(Boolean).join(' · ')
  const progress=el('div',{class:'tp-part'},
    el('div',{class:'tp-row'},
      data.typed?el('div',{},el('span',{class:'tp-title'},done?'Finished':data.percent+'%'),el('span',{class:'tp-soft'},' '+data.typed+' of '+many(data.total,'sentence')))
        :el('div',{class:'tp-soft'},'You have not typed this paper yet.'),
      button(done?'Open':data.typed?'Continue':'Start',"tp-primary",act.practice,{title:'Practice this paper in Type Papers'})),
    data.typed?el('div',{class:'tp-bar',role:'progressbar','aria-label':'Sentences typed','aria-valuenow':data.typed,'aria-valuemax':data.total},el('div',{style:'width:'+data.percent+'%'})):null,
    data.typed&&facts?el('p',{class:'tp-soft'},facts):null)

  const shown=panel.expanded?data.words:data.words.slice(0,SHOWN)
  const row=w=>{
    const entry=meanings.get(w.key),meaning=w.comment||(w.kind==='word'?shortMeaning(entry):'')
    const place=w.label?'p. '+w.label:''
    const tip=[w.text+(entry?.[0]?'  /'+entry[0]+'/':''),w.comment,entry?.[1],w.errors?'Mistyped '+many(w.errors,'time'):'',place&&'Click to open '+place].filter(Boolean).join('\n')
    const mark=button(w.known?'Undo':'Known','tp-known',()=>{
      const next=w.known=!w.known
      act.known(w,next)
      item.classList.toggle('done',next)
      mark.textContent=next?'Undo':'Known'
    },{title:'Take this word off the list. Your highlight stays.','aria-label':'Mark '+w.text+' as known'})
    const item=el('li',{class:w.known?'done':''},
      el('button',{type:'button',class:'tp-word',title:tip,onclick:()=>act.open(w)},
        el('i',{class:'tp-dot'+(w.marked?'':' typed'),style:w.marked?'background-color:'+data.color:''}),
        el('b',{},w.text),el('span',{},meaning||place)),mark)
    return item
  }
  const count=data.words.length
  const words=el('div',{class:'tp-part'},
    el('div',{class:'tp-row'},el('div',{class:'tp-title'},'Words in this paper',count?el('span',{},String(count)):null),
      data.due?button('Review '+data.due,'tp-link',act.review,{title:'Review the due words of this paper as short exercises'}):null),
    count?el('ul',{},...shown.map(row)):el('p',{class:'tp-soft'},'Highlight a word in '+(data.colorName||'grey')+' while you read. It appears here with its meaning.'),
    count?el('div',{class:'tp-row'},
      el('div',{},count>SHOWN?button(panel.expanded?'Show fewer':'Show all '+count,'tp-link',()=>{panel.expanded=!panel.expanded;redraw()}):''),
      button('Word notebook','tp-link',act.notebook,{title:'Open the word notebook for this paper'})):null)

  const max=Math.max(1,...data.days.map(d=>d.sentences))
  const report=data.week?el('div',{class:'tp-part tp-row'},
    el('div',{},el('div',{class:'tp-title'},'Today',el('span',{},data.minutes+' of '+data.goal+' min')),
      el('div',{class:'tp-soft'},data.streak>1?data.streak+' days in a row':many(data.week,'sentence')+' this week')),
    el('div',{class:'tp-days',role:'img','aria-label':'Sentences typed in the last 7 days: '+data.days.map(d=>d.sentences).join(', '),title:'Sentences typed in the last 7 days'},
      ...data.days.map(d=>el('i',{class:d.sentences?'on':'',style:'height:'+Math.round(100*d.sentences/max)+'%'}))),
    button('Report','tp-link',act.report,{title:'Open the practice report'})):null

  body.replaceChildren(el('style',{},CSS),el('div',{class:'tp-side'},...[progress,words,report].filter(Boolean)))
}

export function message(doc,body,text){
  const p=doc.createElementNS('http://www.w3.org/1999/xhtml','p')
  p.style.cssText='margin:4px;color:var(--fill-secondary)'
  p.textContent=text
  body.replaceChildren(p)
}
export {HIGHLIGHT_COLORS} from './notebook.mjs'
