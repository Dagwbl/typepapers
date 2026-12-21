"use strict";

function normalizePDF(raw) {
  return raw.normalize("NFKC").replace(/\r\n?/g,"\n")
    .replace(/\u00ad[ \t]*\n?/g,"").replace(/[\u200b\ufeff]/g,"")
    .replace(/[“”]/g,'"').replace(/[‘’]/g,"'").replace(/[–—−]/g,"-")
    .replace(/(\p{Ll})-[ \t]*\n[ \t]*(?=\p{Ll})/gu,"$1")
    .replace(/[ \t]+/g," ").trim()
}
function paperText(raw,trim=true){
  if(!trim) return normalizePDF(raw).replace(/\s+/g," ")
  return parsePaper(raw).flatMap(s=>s.rows.map(r=>r.text)).join(" ")
}

const knownHeading=/^(?:abstract|summary|introduction|background(?: and motivation)?|related (?:work|literature)|literature review|theoretical framework|motivation|materials and methods|methods?(?: and materials)?|methodology|study design|participants|data(?: and methods)?|analysis|statistical analysis|experimental (?:setup|design)|experiments?|evaluation|results?(?: and discussion)?|findings|discussion(?: and conclusions?)?|limitations|future work|conclusions?(?: and future work)?|implications|overview|objectives?)$/i
const ending=/^(?:references(?: and notes)?|bibliography|literature cited|works cited|acknowledg(?:e)?ments?|author contributions|conflicts? of interest|declaration of competing interest|funding|supplementary (?:material|information)|appendix(?: [a-z])?)$/i
const numbering=/^(?:\d+(?:\.\d+)*|[IVX]+)[.)]?\s+/
function cleanProse(text,keepCitations=false){
  if(!keepCitations)text=text.replace(/\s*\[\s*\d{1,3}(?:\s*[,;-]\s*\d{1,3})*\s*\]/g,"")
  return text.replace(/\s+([,.;:!?])/g,"$1").replace(/\s+/g," ").trim()
}
function parsePaper(raw,blocks=[],keepCitations=false){
  const structured=blocks.length>0
  const lines=structured ? blocks : normalizePDF(raw).split(/[\n\f]+/).map(text=>({text}))
  const repeated=new Map()
  for(const {text,page} of lines){
    if(page==null || text.length>95 || /[.?!]$/.test(text))continue
    const key=text.replace(/\d+/g,"#")
    if(!repeated.has(key))repeated.set(key,new Set())
    repeated.get(key).add(page)
  }
  const sections=[]
  let name="Paper",parts=[],started=false
  function flush(){
    if(!parts.length)return
    const rows=[]
    for(const part of parts){
      const text=cleanProse(part.text,keepCitations)
      for(const sentence of splitPaper(text))rows.push({text:sentence,page:part.page,label:part.label,section:name})
    }
    if(rows.length)sections.push({name,rows})
    parts=[]
  }
  for(const block of lines){
    if(/^(?:pageHeader|pageFooter|header|footer|pageNumber|footnote|figure|caption|table|formula|equation|reference|title|author)$/i.test(block.type))continue
    let text=paperText(block.text,false)
    if(!text || /^(?:page\s*)?\d+(?:\s*(?:\/|of)\s*\d+)?$/i.test(text))continue
    if((repeated.get(block.text.replace(/\d+/g,"#"))?.size||0)>=3)continue
    if(/^(?:doi\s*:|https?:\/\/(?:dx\.)?doi\.org\/|arxiv:|©|keywords?\s*[:\-]|index terms\s*[:\-]|downloaded from|corresponding author:|(?:fig(?:ure)?\.?|table)\s+\d+[.:]\s)/i.test(text))continue
    const inline=text.replace(numbering,"").match(/^(abstract|introduction|summary|methods|results|discussion|conclusions?)\s*[:.-]\s*(.{5,})$/i)
    const heading=(inline?.[1]||text).replace(numbering,"").replace(/[:.]$/,"").trim()
    if(ending.test(heading) && (started||parts.length))break
    const explicit=knownHeading.test(heading)
    const numbered=!/^I [a-z]/.test(text) && numbering.test(text) && /^[A-Z]/.test(heading) && !/[.?!]$/.test(text)
    const semantic=block.type==="heading" && (started||numbered) && !/[?!]$/.test(text)
    if(explicit || ((numbered||semantic) && heading.length<85 && heading.split(/\s+/).length<=10)){
      if(!started && (explicit||numbered) && /^(abstract|summary|introduction|background)/i.test(heading)) parts=[]
      flush()
      name=heading
      started=true

      if(!inline)continue
      text=inline[2]
    } else if(block.type==="heading" && !started) continue
    if(!/[\p{L}\p{N}]/u.test(text) || /^(?:[A-Za-z\d]\s+){6,}[A-Za-z\d]$/.test(text))continue
    const last=parts.at(-1)
    if(last && !structured){
      last.text+=" "+text
    }else if(last && !/[.!?]["')\]]?$/.test(last.text) && /^[a-z]/.test(text)){
      last.text=normalizePDF(last.text+"\n"+text).replace(/\s+/g," ")
    }else parts.push({...block,text})
  }
  flush()
  return sections
}

// A partial highlight can identify a sentence only if the match is unambiguous.
function highlightedRows(annotations,rows,color="",expand=true){
  const norm=s=>cleanProse(paperText(s,false)).toLowerCase().replace(/[^\p{L}\p{N}]+/gu," ").trim()
  const normalized=rows.map(r=>" "+norm(r.text)+" ")
  const out=[], seen=new Set()
  for(const a of annotations){
    if(color && a.color!==color)continue
    for(const text of splitPaper(paperText(a.text,false))){
      const needle=" "+norm(text)+" "
      let matches=[]
      if(expand && needle.trim())normalized.forEach((s,i)=>{
        if(s.includes(needle) && (a.page==null||rows[i].page==null||a.page===rows[i].page))matches.push(i)
      })
      const match=matches.length===1?rows[matches[0]]:null
      const id=match?"row-"+matches[0]:a.key+"-"+text
      if(seen.has(id))continue
      seen.add(id)
      out.push({...a,text:match?.text||text,section:match?.section||"Highlights",excerpt:text})
    }
  }
  return out
}

function splitPaper(text) {
  const result = [];
  let pending = "";
  for (const {segment} of new Intl.Segmenter("en", {granularity:"sentence"}).segment(text)) {
    pending += segment;
    if (/\b(?:dr|mr|prof|figs?|eq|et al|e\.g|i\.e|vs)\.\s*$/i.test(pending)) continue;
    result.push(pending.trim());
    pending = "";
  }
  if (pending.trim()) result.push(pending.trim());
  return result.filter(Boolean).flatMap(sentence => {
    const parts = [];
    while (sentence.length > 500) {
      const space = sentence.lastIndexOf(" ", 480);
      const end = space > 200 ? space : 480;
      parts.push(sentence.slice(0,end));
      sentence = sentence.slice(end).trimStart();
    }
    return [...parts, sentence];
  });
}
if (typeof module !== "undefined") module.exports = {cleanProse,paperText, splitPaper, parsePaper, highlightedRows};


