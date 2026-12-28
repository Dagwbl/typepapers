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
const ending=/^(?:references(?: and notes)?|bibliography|literature cited|works cited|acknowledg(?:e)?ments?|author contributions|conflicts? of interest|declaration of (?:competing )?interests?|disclosure statement|data availability(?: statement)?|credit authorship contribution statement|orcid|notes on contributors|funding|supplementary (?:material|information)|appendix(?: [a-z])?)$/i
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
const skipped=/^(?:nomenclature|abbreviations|list of (?:abbreviations|symbols|notations?)|notations?|symbols|highlights|graphical abstract)$/i
const proseWord=/\b(?:the|of|and|was|were|is|are|in|to|with|for|by|on|as|that|this|which|from|at|be|has|have|can|an|a)\b/i
// Table cells, axis ticks and equations: mostly numbers or symbols, with no ordinary words.
function isNonProse(text){
  const tokens=text.split(/\s+/).filter(Boolean)
  const numeric=tokens.filter(t=>/^[(\[]?[-+±]?\d[\d.,:/%±-]*[)\]]?%?$/.test(t)).length
  if(tokens.length>=2 && numeric/tokens.length>=0.45)return true
  if((text.match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}]/gu)||[]).length>=4)return false
  // Formula symbols, including "+" and "=" that some fonts extract as "þ" and "1⁄4".
  const math=tokens.filter(t=>/^(?:[A-Z][A-Za-z]{0,2}\d|\d+[A-Z]|[þ=+×→←⇌!<>≤≥]$|1⁄4)/.test(t)).length
  if(!proseWord.test(text) && (math/tokens.length>=0.5 || /\(\d+[a-z]?\)$/.test(text)) && tokens.length<15)return true
  if(/[.?!:;]$/.test(text) || tokens.length>=15)return false
  return !/\b[a-z]{3,}\b/.test(text)
}
function isProseLine(text){
  const tokens=text.split(/\s+/)
  const numeric=tokens.filter(t=>/\d/.test(t)).length
  return tokens.length>=8 && numeric/tokens.length<0.3 && /\b(?:the|was|were|is|are|this|that|which|has|have|been|can|with|by)\b/i.test(text)
}
// PDF extraction drops the hyphen of compounds broken across lines ("cementbased"), and
// sometimes keeps the hyphen of a word broken across lines ("model-ling"). The running text of
// the paper decides which spelling is right. Table cells do not count: narrow columns break
// words anywhere ("superpl-asticizer").
function compoundRepair(lines){
  const running=lines.filter(l=>!/^(?:table|figure|image|formula|equation|math)$/i.test(l.type))
  const pairs=text=>text.matchAll(/\b(\p{L}{2,})-(\p{L}{2,})\b/gu)
  const text=running.map(l=>l.text).join("\n")
  const found=new Map()  // joined spelling -> length of the first half, and how often each spelling occurs
  for(const m of pairs(text)){
    const key=(m[1]+m[2]).toLowerCase(),entry=found.get(key)||{cut:0,split:0,joined:0}
    entry.cut=m[1].length;entry.split++
    found.set(key,entry)
  }
  for(const m of text.matchAll(/(?<![\p{L}-])\p{L}{4,}(?![\p{L}-])/gu)){
    const entry=found.get(m[0].toLowerCase())
    if(entry)entry.joined++
  }
  const isWord=entry=>entry.joined>=3*entry.split
  const hyphenate=(s,cutOf)=>s.replace(/\b\p{L}{4,}\b/gu,w=>{
    const cut=cutOf(w.toLowerCase())
    return cut?w.slice(0,cut)+"-"+w.slice(cut):w
  })
  // Up to 1.0.3 any hyphenated spelling won, table cells included. Saved progress may identify
  // a sentence by that text.
  const old=new Map()
  for(const m of pairs(lines.map(l=>l.text).join("\n")))old.set((m[1]+m[2]).toLowerCase(),m[1].length)
  return {
    repair:s=>found.size?hyphenate(s,key=>{const e=found.get(key);return e&&!isWord(e)?e.cut:0})
      .replace(/(?<![\p{L}-])(\p{L}{2,})-(\p{L}{2,})(?![\p{L}-])/gu,(w,a,b)=>{
        const e=found.get((a+b).toLowerCase())
        return e&&isWord(e)?a+b:w
      }):s,
    former:s=>old.size?hyphenate(s,key=>old.get(key)):s
  }
}
const headKey=text=>text.toLowerCase().replace(/[^a-z]+/g,"")
// A reflowable EPUB or local text document supplies semantic blocks, not OCR page furniture.
// Avoid all PDF-only metadata, reference, repeated-header and compound-repair
// heuristics here: a book may legitimately contain those words in its prose.
function parseSemanticBlocks(blocks,keepCitations,outline){
  const marks=new Map(outline.map(o=>[o.index,o]));
  const sections=[],headings=[];
  let current={name:"Paper",level:1,number:"",section:null},rows=[],para=0;
  function flush(){
    if(!rows.length)return;
    current.section=sections.length;
    if(!headings.includes(current))headings.push(current);
    sections.push({name:current.name,level:current.level,number:current.number,rows});
    rows=[];
  }
  for(const block of blocks){
    const text=paperText(block.text,false);
    if(!text)continue;
    if(block.type==="heading"){
      flush();
      const mark=marks.get(block.index),title=mark?.title||text;
      current={name:title.replace(numbering,"").trim()||title,
        level:mark?.level||1,number:(title.match(numbering)?.[0]||"").trim().replace(/[.)]$/,""),section:null};
      headings.push(current);
      continue;
    }
    para++;
    for(const sentence of splitPaper(cleanProse(text,keepCitations))){
      if(!/[\p{L}\p{N}]/u.test(sentence))continue;
      rows.push({text:sentence,page:block.page,label:block.label,section:current.name,sec:sections.length,para});
    }
  }
  flush();
  sections.outline=headings;
  return sections;
}

// outline: [{title,level,index}] from the PDF's bookmarks, where index is the heading's block.
function parsePaper(raw,blocks=[],keepCitations=false,outline=[]){
  if(blocks.some(b=>b.sourceType==="local" || b.sourceType==="epub"))return parseSemanticBlocks(blocks,keepCitations,outline)
  const structured=blocks.length>0
  const marks=new Map()
  if(structured)for(const o of outline)if(Number.isInteger(o.index) && !marks.has(o.index))marks.set(o.index,o)
  const outlined=marks.size>=2
  let lines
  if(structured)lines=blocks
  else{
    // Plain text has no page objects. Form feeds, or blank lines in Zotero's extracted text, mark pages.
    const text=normalizePDF(raw)
    let pages=text.split("\f")
    if(pages.length<2){
      const blank=text.split(/\n[ \t]*\n/)
      if(blank.length>=3)pages=blank
    }
    lines=pages.flatMap((p,i)=>p.split("\n").filter(t=>t.trim()).map(text=>({text:text.trim(),pageHint:pages.length>1?i:null})))
  }
  const {repair,former}=compoundRepair(lines)
  // Running heads and footers repeat on many pages, with a changing page number or year.
  const repeated=new Map()
  for(const {text,type,page:blockPage,pageHint} of lines){
    if(text.length>95 || (/[.?!]$/.test(text) && !/\bet al\.$/i.test(text)) || numbering.test(text))continue
    const key=headKey(text)
    if(key.length<4)continue
    if(!repeated.has(key))repeated.set(key,new Set())
    repeated.get(key).add(blockPage??pageHint??repeated.get(key).size)
  }
  const sections=[]
  let name="Paper",level=1,number="",parts=[],started=false,skipping=false,table=null,para=0
  // Every heading, including parents without text of their own, for an outline view.
  const headings=[]
  let heading0={name,level,number,section:null}
  function flush(){
    if(!parts.length)return
    const rows=[]
    for(const part of parts){
      // Inline list markers ("are: 1. The grouts") would otherwise become sentences of their own.
      const text=cleanProse(repair(part.text),keepCitations).replace(/(^|[a-z][.:;]|[.:;]\s+)(?<!\b(?:[Ff]igs?|[Ee]qs?|[Nn]os?|[Rr]efs?|[Ss]ec|[Tt]ab|[Vv]ol|pp?|ch|al)\.\s*)\(?\d{1,2}[.)]\s+(?=[A-Z])/g,"$1 ").replace(/\s+/g," ").trim()
      para++
      for(const sentence of splitPaper(text)){
        // A citation left on its own ("[18].") is not a sentence.
        if(/^[\s\d[\],;.-]+$/.test(sentence))continue
        const row={text:sentence,page:part.page,label:part.label,section:name,sec:sections.length,para},was=former(sentence)
        if(was!==sentence)row.was=was
        rows.push(row)
      }
    }
    if(rows.length){
      if(heading0.section==null){heading0.section=sections.length;if(!headings.includes(heading0))headings.push(heading0)}
      sections.push({name,level,number,rows})
    }
    parts=[]
  }
  for(const block of lines){
    // Furniture can include a section heading that sits beside line numbers in preprints.
    if((block.flowClass==="excluded" || block.flowClass==="auxiliary") && !knownHeading.test(block.text.replace(numbering,"").replace(/[:.]$/,"").trim()))continue
    if(/^(?:pageHeader|pageFooter|header|footer|pageNumber|footnote|figure|image|caption|table|formula|equation|math|reference|title|author)$/i.test(block.type))continue
    let text=paperText(block.text,false)
    if(block.type==="listitem")text=text.replace(/^(?:\(?(?:\d+|[a-z]|[ivx]+)[.)]|[•●▪◦*-])\s+/i,"")
    if(!text || /^(?:page\s*)?\d+(?:\s*(?:\/|of)\s*\d+)?$/i.test(text))continue
    const pageNow=block.page??block.pageHint
    if(table!=null && (pageNow!==table || isProseLine(text) || numbering.test(text) || knownHeading.test(text)))table=null
    if(table!=null)continue
    if((repeated.get(headKey(block.text))?.size||0)>=3)continue
    if(metadataLine.test(text) || /^CONTACT\s/.test(text))continue
    text=stripMetadata(text)
    if(!text || isMetadata(text))continue
    if(/^(?:doi\s*:|https?:\/\/(?:dx\.)?doi\.org\/|arxiv:|©|keywords?\s*[:\-]|index terms\s*[:\-]|downloaded from|corresponding author:)/i.test(text))continue
    if(/^(?:fig(?:ure)?\.?|table|scheme|plate)\s+[A-Z]?\d+[a-z]?\s*[.:|]\s/i.test(text)){
      // In plain text the rows of a table follow its caption until prose resumes.
      if(!structured && /^table/i.test(text))table=pageNow??-1
      continue
    }
    const inline=text.replace(numbering,"").match(/^(abstract|introduction|summary|methods|results|discussion|conclusions?)\s*[:.-]\s*(.{5,})$/i)
    const heading=(inline?.[1]||text).replace(numbering,"").replace(/[:.]$/,"").trim()
    if(ending.test(heading) && (started||parts.length))break
    const mark=marks.get(block.index)
    const explicit=knownHeading.test(heading) || !!mark
    // With an outline, trust it over guesses from numbering and font size.
    const numbered=!outlined && block.type!=="listitem" && !/^I [a-z]/.test(text) && numbering.test(text) && /^[A-Z]/.test(heading) && !/[.?!]$/.test(text)
    const semantic=!outlined && block.type==="heading" && (started||numbered) && !/[?!]$/.test(text)
    if(skipped.test(heading) && (block.type==="heading" || !structured)){
      skipping=true;continue
    }
    if(explicit || ((numbered||semantic) && heading.length<85 && heading.split(/\s+/).length<=10)){
      if(!started && (explicit||numbered) && /^(abstract|summary|introduction|background)/i.test(heading)) parts=[]
      flush()
      name=mark?mark.title.replace(numbering,"").trim()||heading:heading
      number=(text.match(numbering)?.[0]||mark?.title.match(numbering)?.[0]||"").trim().replace(/[.)]$/,"")
      level=mark?.level||(number?number.split(".").length:1)
      heading0={name,level,number,section:null}
      headings.push(heading0)
      started=true
      skipping=false

      if(!inline)continue
      text=inline[2]
    } else if(block.type==="heading" && (!started || outlined)) continue
    // Nomenclature boxes can sit beside the body without a heading after them.
    if(skipping && !isProseLine(text))continue
    skipping=false
    if(!/[\p{L}\p{N}]/u.test(text) || /^(?:[A-Za-z\d]\s+){6,}[A-Za-z\d]$/.test(text) || isNonProse(text))continue
    const last=parts.at(-1)
    const continues=last && block.previousPart!=null && block.previousPart===last.index
    if(last && !structured && !(/[.!?]["')\]]?$/.test(last.text) && /^[A-Z]/.test(text))){
      last.text+=" "+text
    }else if(last && block.type!=="listitem" && (continues || (!/[.!?:]["')\]]?$/.test(last.text) && /^[a-z\d]/.test(text)))){
      last.text=normalizePDF(last.text+"\n"+text).replace(/\s+/g," ")
    }else parts.push({...block,text})
  }
  flush()
  sections.outline=headings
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
    if (/\b(?:dr|mr|mrs|ms|prof|figs?|eq|et al|e\.g|i\.e|vs)\.\s*$/i.test(pending)) continue;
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


