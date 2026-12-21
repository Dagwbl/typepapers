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
// Publisher and author metadata that PDF text extraction mixes into the body,
// usually from first-page footnotes and running headers.
const email=/(?:\be-?mails?(?: address(?:es)?)?\s*[:.]?\s*)?[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi
const copyright=/(?:©|ß|\(c\)|copyright\s*(?:©|\(c\))?)\s*(?:19|20)\d{2}\b/i
const metadataLine=new RegExp("^(?:"+[
  "\\*?\\s*(?:corresponding authors?\\b|correspondence(?: to\\b|\\s*:)|address for correspondence\\b)",
  "\\*?\\s*(?:e-?mails?(?: address(?:es)?)?|tel(?:ephone)?|fax|orcid)\\s*[:.]",
  "(?:©|(?:ß|\\(c\\)|copyright\\s*(?:©|\\(c\\))?)\\s*(?:19|20)\\d{2}\\b|copyright\\s*:)",
  "(?:article history|to cite this article|to link to this article|cite this article|how to cite)\\b",
  "citation\\s*:",
  "(?:received|revised|accepted|published(?: online)?|available online)\\s*:?\\s*(?:\\d{1,2}\\s+[A-Za-z]+|[A-Za-z]+\\s+\\d{1,2},?)\\s+(?:19|20)\\d{2}",
  "(?:e-?)?issn\\b",
  "(?:downloaded|accessed) (?:by|from)\\b",
  "(?:this is an open access article|this article is licensed under|licensee\\s)",
  "\\d*\\s*[A-Z][A-Z.\\s'-]*\\bET AL\\.?\\s*\\d*$",
  "(?:19|20)\\d{2}\\s*,\\s*vol\\.?\\s*\\d+",
  "vol(?:ume)?\\.?\\s*\\d+\\s*,\\s*(?:no|issue)\\.?\\s*\\d+",
].join("|")+")","i")
const metadataAnywhere=/\b(?:all rights reserved|informa uk limited|trading as taylor & francis|published by (?:elsevier|springer|taylor & francis|informa|wiley|the royal society|iop)|creative commons (?:attribution|licen[cs]e)|elsevier (?:ltd|b\.v\.|inc)|springer nature|john wiley & sons|crown copyright)\b/i
function isMetadata(text){
  if(metadataLine.test(text) || /^CONTACT\s/.test(text) || /^\W*$/.test(text.replace(email,"")))return true
  // Long blocks are prose with a glued fragment: stripMetadata cleans those instead.
  return text.length<=200 && (copyright.test(text) || metadataAnywhere.test(text))
}
// Remove metadata fragments that share a line with prose.
function stripMetadata(text){
  return text.replace(/\*?\s*corresponding authors?\.?\s*(?:at\s*:?)?[^.@]{0,80}?\s*(?=[\w.+-]+@|e-?mail)/gi," ")
    .replace(email," ")
    .replace(/(?:©|ß|\(c\)|copyright)\s*(?:19|20)\d{2}\b.*?(?:group|ltd\.?|limited|inc\.?|llc|gmbh|b\.v\.|publishing|press|society|authors?|reserved\.?|$)/gi," ")
    .replace(/\ball rights reserved\.?/gi," ")
    .replace(/\s+/g," ").trim()
}

function cleanProse(text,keepCitations=false){
  if(!keepCitations)text=text.replace(/\s*\[\s*\d{1,3}(?:\s*[,;-]\s*\d{1,3})*\s*\]/g,"")
  return text.replace(/\s+([,.;:!?])/g,"$1").replace(/\s+/g," ").trim()
}
function parsePaper(raw,blocks=[],keepCitations=false){
  const structured=blocks.length>0
  let lines
  if(structured)lines=blocks
  else{
    // Plain text has no page objects. Form feeds still mark pages for header detection.
    const pages=normalizePDF(raw).split("\f")
    lines=pages.flatMap((p,i)=>p.split("\n").filter(t=>t.trim()).map(text=>({text:text.trim(),pageHint:pages.length>1?i:null})))
  }
  const repeated=new Map()
  for(const {text,page:blockPage,pageHint} of lines){
    const page=blockPage??pageHint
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
    if(metadataLine.test(text) || /^CONTACT\s/.test(text))continue
    text=stripMetadata(text)
    if(!text || isMetadata(text))continue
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
if (typeof module !== "undefined") module.exports = {isMetadata,cleanProse,paperText, splitPaper, parsePaper, highlightedRows};


