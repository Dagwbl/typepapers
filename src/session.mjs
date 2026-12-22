// Adapted from TypeWords TypingArticle.vue savePracticeData/applyPracticeCache
// and the practice-articles wrong() handler. GPL-3.0, 2026-12-20.
// Non-security content identifier. Avoid storing PDF sentences in preferences.
export function fingerprint(text){
  let h=2166136261
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619)
  return text.length+'-'+(h>>>0).toString(36)
}
export function locate(rows,point){
  if(!point||!rows.length)return -1
  const matches=row=>row && (!point.key||row.key===point.key) && fingerprint(row.text)===point.id
  if(matches(rows[point.index]))return point.index
  const found=rows.findIndex(matches)
  if(found<0||rows.slice(found+1).some(matches))return -1
  return found
}
export function resume(rows,point){
  const index=locate(rows,point)
  if(index<0)return null
  const text=rows[index].text
  if(!Number.isInteger(point.offset)||point.offset<0||point.offset>text.length)return null
  return {...point,index,input:text.slice(0,point.offset)}
}
export function sourceKey(info){
  return info.kind==='paper'?'paper':fingerprint(JSON.stringify(info))
}
export function stripWord(word){
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,'')
}
export function tokenAt(text,offset){
  for(const m of text.matchAll(/\S+/gu)){
    if(m.index<=offset && offset<m.index+m[0].length)return {text:m[0],offset:m.index}
  }
}
export function wrongWord(text,offset){
  if(!/\p{L}/u.test(text[offset]||''))return
  const word=tokenAt(text,offset)
  if(!word)return
  const temp=stripWord(word.text).toLowerCase()
  if(temp.length<2 || temp.length>72 || !/^[\p{L}][\p{L}'-]*$/u.test(temp))return
  return {word:temp,offset:word.offset}
}
export function recordWrong(words,word,source,now=Date.now()){
  const prior=words.find(v=>v.word===word)
  if(prior?.status==='ignored')return
  if(prior){
    prior.errors++
    prior.source=source
    prior.last=now
    prior.status='active'
    prior.state={...prior.state,due:now,days:0}
    return prior
  }
  const entry={word,errors:1,first:now,last:now,source,status:'active',state:{}}
  words.push(entry)
  return entry
}

// Whether a saved id names this row, also by the spelling an earlier version gave it (row.was).
export function isRow(row,id){
  return fingerprint(row.text)===id||row.was!=null&&fingerprint(row.was)===id
}
// The two spellings differ only in hyphens. Find the same place in the new one.
function moveOffset(was,text,offset){
  let i=0,j=0
  while(j<offset&&i<text.length){
    if(was[j]===text[i]){i++;j++}
    else if(was[j]==='-')j++
    else if(text[i]==='-')i++
    else return null
  }
  return i
}
function resumeFormer(rows,point){
  const old=resume(rows.map(r=>({key:r.key,text:r.was??r.text})),point)
  if(!old)return null
  const {text,was=text}=rows[old.index],offset=moveOffset(was,text,old.offset)
  return offset==null?null:{...old,input:text.slice(0,offset),offset}
}

// v0.7 removed numbered citations. Validate the old sentence before mapping
// its prefix to the visible source. Never guess between duplicate sentences.
export function resumeWithCitations(rows,point,clean=globalThis.cleanProse){
  const exact=resume(rows,point)||resumeFormer(rows,point)
  if(exact||!point||point.signature||!clean)return exact
  const legacy=resume(rows.map(r=>({key:r.key,text:clean(r.text)})),point)
  if(!legacy)return null
  const text=rows[legacy.index].text
  if(legacy.input===clean(text))return {...legacy,input:text,offset:text.length}
  for(let i=legacy.offset;i<=text.length;i++){
    if(clean(text.slice(0,i))===legacy.input.trimEnd()&&text.slice(0,i).endsWith(legacy.input.slice(-1))){
      return {...legacy,input:text.slice(0,i),offset:i}
    }
  }
  return null
}
