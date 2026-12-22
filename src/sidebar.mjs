// The Type Papers section in Zotero's right sidebar. Zotero has no Vue there, so this file
// builds plain elements and uses Zotero's own CSS colors. addon/bootstrap.js loads the built copy
// (addon/content/sidebar.js) and passes in the data and the actions.
import {buildNotebook,isDue,view,GREY,THRESHOLD} from './notebook.mjs'
import {aggregate} from './academic.mjs'
import {week,dayKey,speedOf,accuracyOf} from './study.mjs'
import {streak} from './learning.mjs'
import {wordUrl,playWord} from './youdao.mjs'

const LIMIT=100 // the rest is in the word notebook
const many=(n,word)=>n+' '+word+(n===1?'':'s')

// Everything the section shows for one paper.
// local and remote are progress records: this computer's, and the one from the synced Zotero note.
export function summarize({pdf,local,remote,point,marks=[],vocabulary=[],state=()=>null,settings={},read=()=>null,goals={},now=Date.now()}){
  const progress=[local,remote].filter(Boolean).sort((a,b)=>(b.updated||0)-(a.updated||0))[0]
  const total=progress?.sentences||0,typed=Math.min(total,progress?.typed||0)
  const entries=view(buildNotebook({typed:aggregate(vocabulary,state),marks,state,threshold:settings.notebookThreshold||THRESHOLD}),{paper:pdf,status:'active'})
  const words=entries.map(e=>{
    const own=e.sources.filter(s=>s.pdf===pdf),at=own.find(s=>s.type==='highlight')||own[0]
    return {key:e.key,text:e.text,kind:e.kind,comment:e.comment,errors:e.errors,missed:e.missed,saved:!!e.saved,marked:own.some(s=>s.type==='highlight'),
      due:isDue(e,now),state:e.state,page:at.page,annotation:at.annotation,label:at.label||(Number.isInteger(at.page)?String(at.page+1):'')}
  })
  words.sort((a,b)=>b.marked-a.marked)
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

// Reads one word aloud with a voice installed on this computer. False when there is none.
export function speak(win,text,settings={}){
  const synth=win.speechSynthesis,voices=(synth?.getVoices()||[]).filter(v=>v.localService&&v.lang.startsWith('en'))
  const voice=voices.find(v=>v.voiceURI===settings.voice)||voices.find(v=>v.default)||voices[0]
  if(!voice)return false
  const speech=new win.SpeechSynthesisUtterance(text)
  speech.voice=voice
  speech.lang=voice.lang
  speech.volume=(settings.articleSoundVolume??80)/100
  synth.cancel()
  synth.speak(speech)
  return true
}

// Uses a Youdao recording when that is chosen, and the installed voice when there is none.
let stopWord
export function pronounce(win,text,settings={}){
  stopWord?.()
  stopWord=null
  const url=wordUrl(text,settings.wordVoice)
  if(!url)return speak(win,text,settings)
  win.speechSynthesis?.cancel()
  stopWord=playWord(url,{volume:(settings.articleSoundVolume??80)/100,speed:settings.articleSoundSpeed??1,
    create:()=>new win.Audio(),failed:()=>speak(win,text,settings)})
  return true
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
    // The meanings already read, so that the section never waits for the dictionary to load.
    seen:words=>new Map(words.map(w=>[w,known.get(w)||null])),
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

// Zotero's pane grows with the widest line inside it. Without inline-size containment, one long meaning on a
// single line makes the pane wider than the window shows, and every button on the right is out of sight.
const CSS=`
.tp-side{contain:inline-size;display:flex;flex-direction:column;gap:12px;padding:4px 4px 8px;color:var(--fill-primary);font-size:inherit;line-height:1.4;
  --tp:light-dark(#3e68c6,#3f6bd1);--tp-ink:light-dark(#3b63bd,#8fb0f5);--tp-red:light-dark(#b81d29,#ff8a90)}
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
.tp-side button.tp-link:hover,.tp-side button.tp-icon:hover{background:var(--fill-quinary)}
.tp-side button{flex:none;white-space:nowrap}
.tp-side button.tp-icon{display:grid;place-items:center;width:24px;height:24px;color:var(--fill-secondary)}
.tp-side button.tp-icon:hover{color:var(--tp-ink)}
.tp-side button.tp-icon:disabled{opacity:.4}
.tp-side svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.tp-side .tp-bar{height:4px;border-radius:2px;background:var(--fill-quarternary);overflow:hidden;margin-block:7px 9px}
.tp-side .tp-bar div{height:100%;border-radius:2px;background:var(--tp-ink)}
.tp-side .tp-group{display:flex;align-items:center;gap:6px;margin-top:6px}
.tp-side .tp-dot{flex:none;width:8px;height:8px;border-radius:50%}
.tp-side .tp-dot.typed{border:1.5px solid var(--tp-red)}
.tp-side .tp-dot.spoken{border:1.5px solid var(--tp-ink)}
.tp-side .tp-dot.added{border:1.5px dashed var(--fill-secondary)}
.tp-side ul{list-style:none;margin:2px -4px 0;padding:0}
.tp-side li{position:relative;border-radius:5px}
.tp-side li:hover,.tp-side li:focus-within,.tp-side li.open{background:var(--fill-quinary)}
.tp-side button.tp-word{width:100%;display:flex;align-items:baseline;gap:8px;padding:3px 4px;text-align:start}
.tp-side .tp-word b{flex:0 1 auto;font-weight:500;max-width:65%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tp-side .tp-word span{flex:1;min-width:0;color:var(--fill-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tp-side li:hover .tp-word,.tp-side li:focus-within .tp-word,.tp-side li.open .tp-word,.tp-side li.done .tp-word{padding-inline-end:80px}
.tp-side .tp-acts{position:absolute;inset-block-start:1px;inset-inline-end:2px;display:flex;opacity:0}
.tp-side li:hover .tp-acts,.tp-side li:focus-within .tp-acts,.tp-side li.open .tp-acts,.tp-side li.done .tp-acts{opacity:1}
.tp-side li.done .tp-word{opacity:.5;text-decoration:line-through}
.tp-side .tp-more{padding:0 4px 6px;white-space:pre-line;overflow-wrap:anywhere;user-select:text}
.tp-side .tp-part+.tp-part{border-top:1px solid var(--fill-quinary);padding-top:10px}
.tp-side button.tp-report{display:flex;align-items:flex-end;gap:8px}
.tp-side .tp-days{flex:none;display:flex;align-items:flex-end;gap:3px;height:24px}
.tp-side .tp-days i{width:7px;min-height:2px;border-radius:1.5px;background:var(--fill-quarternary)}
.tp-side .tp-days i.on{background:var(--fill-tertiary)}
.tp-side .tp-days i.on:last-child{background:var(--tp-ink)}
`

const ICONS={
  listen:'M2.5 6v4h2.5l3.5 3V3L5 6zM11 5.7a3.3 3.3 0 0 1 0 4.6M12.8 3.8a6 6 0 0 1 0 8.4',
  page:'M9 2H4.5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h7a1 1 0 0 0 1-1V5.5zM9 2v3.5h3.5M6 8.5h4M6 11h4',
  known:'M3 8.5l3.2 3.2L13 4.8',
  undo:'M5.5 3L2.5 6l3 3M2.5 6h7a3.5 3.5 0 0 1 0 7H6',
  notebook:'M4.5 2h7a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1zM6 2v12M8.3 5.5h2'
}

// panel keeps {open}, the word whose full entry is shown, between repaints. meanings: Map of word to dictionary entry.
// act: {practice, report, review, notebook, open(word), opened(word), known(word,done), listen(word)}; opened runs when an entry unfolds; listen returns false without a voice.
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
  const icon=name=>{
    const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg'),path=doc.createElementNS('http://www.w3.org/2000/svg','path')
    svg.setAttribute('viewBox','0 0 16 16')
    svg.setAttribute('aria-hidden','true')
    path.setAttribute('d',ICONS[name])
    svg.append(path)
    return svg
  }
  const iconButton=(name,label,run)=>button(icon(name),'tp-icon',run,{title:label,'aria-label':label})

  // This paper and today, with the way into practice and the report.
  const done=data.total>0&&data.typed>=data.total
  const facts=[data.speed&&data.speed+' WPM',data.accuracy&&data.accuracy+'% accuracy',data.last&&'typed '+when(data.last)].filter(Boolean).join(' · ')
  const max=Math.max(1,...data.days.map(d=>d.sentences))
  const progress=el('div',{class:'tp-part'},
    el('div',{class:'tp-row'},
      data.typed?el('div',{title:facts||null},el('span',{class:'tp-title'},done?'Finished':data.percent+'%'),el('span',{class:'tp-soft'},' '+data.typed+' of '+many(data.total,'sentence')))
        :el('div',{class:'tp-soft'},'You have not typed this paper yet.'),
      button(done?'Open':data.typed?'Continue':'Start','tp-primary',act.practice,{title:'Practice this paper in Type Papers'})),
    data.typed?el('div',{class:'tp-bar',role:'progressbar','aria-label':'Sentences typed','aria-valuenow':data.typed,'aria-valuemax':data.total},el('div',{style:'width:'+data.percent+'%'})):null,
    data.typed||data.week?el('div',{class:'tp-row',style:data.typed?'':'margin-top:8px'},
      el('div',{},el('div',{},'Today ',el('span',{class:'tp-soft'},data.minutes+' of '+data.goal+' min')),
        // The daily counters stay on one computer, while the progress above is synced.
        el('div',{class:'tp-soft'},data.streak>1?data.streak+' days in a row':data.week?many(data.week,'sentence')+' this week':'No typing on this computer this week')),
      el('button',{type:'button',class:'tp-link tp-report',onclick:act.report,title:'Open the practice report'},
        el('span',{class:'tp-days',role:'img','aria-label':'Sentences typed in the last 7 days: '+data.days.map(d=>d.sentences).join(', ')},
          ...data.days.map(d=>el('i',{class:d.sentences?'on':'',style:'height:'+Math.round(100*d.sentences/max)+'%'}))),
        'Report')):null)

  // The words come last, so that the list can be as long as it needs to be.
  const items=new Map()
  const toggle=w=>{
    const before=panel.open
    panel.open=before===w.key?null:w.key
    for(const key of [before,panel.open])items.get(key)?.()
    if(panel.open)act.opened?.(w)
  }
  const row=w=>{
    const entry=meanings.get(w.key),meaning=w.comment||(w.kind==='word'?shortMeaning(entry):'')
    const place=w.label?'page '+w.label:''
    const item=el('li')
    const fill=()=>{
      const open=panel.open===w.key
      const listen=iconButton('listen','Listen to '+w.text,()=>{
        if(act.listen(w)===false){listen.disabled=true;listen.title='This computer has no English voice installed'}
      })
      item.className=[w.known&&'done',open&&'open'].filter(Boolean).join(' ')
      item.replaceChildren(
        el('button',{type:'button',class:'tp-word','aria-expanded':String(open),title:open?'Close the entry':'Show the full entry',onclick:()=>{toggle(w);item.firstChild.focus()}},
          el('b',{},w.text),el('span',{},meaning||place)),
        el('div',{class:'tp-acts'},listen,
          iconButton('page','Show in the PDF'+(place&&', '+place),()=>act.open(w)),
          iconButton(w.known?'undo':'known',w.known?'Put '+w.text+' back on the list':'I know this word. Your highlight stays.',()=>{
            w.known=!w.known
            act.known(w,w.known)
            fill()
          })),
        ...(open?[el('div',{class:'tp-more'},
          ...[entry?.[0]&&'/'+entry[0]+'/',w.comment,entry?.[1]].filter(Boolean).map(t=>el('div',{},t)),
          !w.comment&&!entry?.[1]?el('div',{class:'tp-soft'},'No dictionary entry. A comment on the highlight is shown here as its meaning.'):null,
          el('div',{class:'tp-soft'},[w.errors&&'Mistyped '+many(w.errors,'time'),w.missed&&'Not heard '+many(w.missed,'time')+' when spoken',place&&place[0].toUpperCase()+place.slice(1)].filter(Boolean).join(' · ')))]:[]))
    }
    items.set(w.key,fill)
    fill()
    return item
  }
  const count=data.words.length,shown=data.words.slice(0,LIMIT)
  const group=(label,dot,list)=>list.length?[el('div',{class:'tp-group tp-soft'},dot,label+' '+list.length),el('ul',{},...list.filter(w=>shown.includes(w)).map(row))]:[]
  // Each word sits under the first reason it has: highlighted, mistyped, misspoken, added.
  const marked=data.words.filter(w=>w.marked),typed=data.words.filter(w=>!w.marked&&w.errors)
  const spoken=data.words.filter(w=>!w.marked&&!w.errors&&w.missed),added=data.words.filter(w=>!w.marked&&!w.errors&&!w.missed)
  const words=el('div',{class:'tp-part'},
    el('div',{class:'tp-row'},el('div',{class:'tp-title'},'Words in this paper',count?el('span',{},String(count)):null),
      data.due?button('Review '+data.due,'tp-link',act.review,{title:'Review the due words of this paper as short exercises'}):null,
      count?iconButton('notebook','Open the word notebook for this paper',act.notebook):null),
    ...(count?[
      ...group('Highlighted',el('i',{class:'tp-dot',style:'background-color:'+data.color}),marked),
      ...group('Often mistyped',el('i',{class:'tp-dot typed'}),typed),
      ...group('Often misspoken',el('i',{class:'tp-dot spoken'}),spoken),
      ...group('Added by you',el('i',{class:'tp-dot added'}),added),
      count>LIMIT?button('Show the other '+(count-LIMIT)+' in the word notebook','tp-link',act.notebook):null
    ]:[el('p',{class:'tp-soft'},'Highlight a word in '+(data.colorName||'grey')+' while you read. It appears here with its meaning.')]))

  body.replaceChildren(el('style',{},CSS),el('div',{class:'tp-side'},progress,words))
}

export function message(doc,body,text){
  const p=doc.createElementNS('http://www.w3.org/1999/xhtml','p')
  p.style.cssText='margin:4px;color:var(--fill-secondary)'
  p.textContent=text
  body.replaceChildren(p)
}
export {HIGHLIGHT_COLORS} from './notebook.mjs'
