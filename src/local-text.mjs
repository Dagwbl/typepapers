// Local text/Markdown/HTML only. parse5 constructs plain JavaScript nodes, never
// browser DOM nodes: parsing cannot execute scripts, fetch resources or navigate.
import {parse} from 'parse5'
import {marked} from 'marked'

const OMIT=new Set(['script','style','template','noscript','nav','header','footer','aside','form','button','input','select','textarea','option','iframe','frame','object','embed','img','picture','source','video','audio','canvas','svg','math','pre'])
const BLOCK=new Set(['p','div','section','article','main','blockquote','li','dt','dd','ul','ol','dl','table','tr','td','th','figure','figcaption','address','h1','h2','h3','h4','h5','h6','hr'])
const noise=/(?:^|[\s_-])(?:cookie[\s_-](?:banner|notice|consent|popup|dialog)|consent[\s_-](?:banner|notice|manager|dialog)|ads?|advert(?:isement|ising)?|sponsored|sidebar|navbar|navigation|breadcrumbs?|social[\s_-]share|share[\s_-]buttons|related[\s_-](?:posts|articles)|newsletter[\s_-](?:signup|form)|popup|modal)(?:$|[\s_-])/i
const deniedRoles=new Set(['navigation','banner','complementary','contentinfo','dialog','alertdialog','search','form'])
const attrs=node=>Object.fromEntries((node.attrs||[]).map(a=>[a.name,a.value]))
function omit(node,keepHeader=false) {
  if(OMIT.has(node.tagName) && !(keepHeader && node.tagName==='header'))return true
  const a=attrs(node)
  return 'hidden' in a || 'inert' in a || a['aria-hidden']==='true' || deniedRoles.has(a.role)
    || /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\b/i.test(a.style||'')
    || noise.test([a.id,a.class].filter(Boolean).join(' '))
}
function readTree(root){
  const blocks=[],outline=[]
  const emit=(text,type='paragraph',level)=>{
    text=text.replace(/\s+/g,' ').trim()
    if(!text)return
    const index=blocks.length
    blocks.push({text,type,index,sourceType:'local'})
    if(type==='heading')outline.push({title:text,index,level})
  }
  const inline=node=>{
    if(omit(node))return ''
    if(node.nodeName==='#text')return node.value||''
    if(node.tagName==='br')return '\u0000'
    if(node.tagName==='code')return (node.childNodes||[]).map(inline).join('')
    return (node.childNodes||[]).map(inline).join('')
  }
  // Article titles frequently live inside an article/main header. Keep its
  // semantic headings, but not bylines, navigation, cookie controls or the
  // unrelated site-wide header outside the article.
  const headerHeadings=node=>{
    for(const child of node.childNodes||[]){
      if(omit(child))continue
      if(/^h[1-6]$/.test(child.tagName||''))emit(inline(child),'heading',Number(child.tagName[1]))
      else headerHeadings(child)
    }
  }
  const walk=node=>{
    if(omit(node))return
    if(/^h[1-6]$/.test(node.tagName||'')){
      emit(inline(node),'heading',Number(node.tagName[1]));return
    }
    let pending=''
    const flush=()=>{
      // Break explicit line breaks, including dialogue lines, without losing short turns.
      for(const part of pending.split('\u0000'))emit(part,node.tagName==='li'?'listitem':'paragraph')
      pending=''
    }
    for(const child of node.childNodes||[]){
      if(child.tagName==='header' && !omit(child,true) && (['article','main'].includes(node.tagName)||attrs(node).role==='main')){
        flush();headerHeadings(child);continue
      }
      if(omit(child))continue
      if(BLOCK.has(child.tagName)){flush();walk(child)}
      else pending+=inline(child)
    }
    flush()
  }
  walk(root)
  return result(blocks,outline)
}
function result(blocks,outline=[]){
  return {text:blocks.map(b=>b.text).join('\n'),blocks,outline}
}
export function readHTML(source,{markdown=false}={}){
  const tree=parse(source,{scriptingEnabled:false})
  const candidates=[]
  let body
  const collect=node=>{
    if(omit(node))return
    if(node.tagName==='body')body=node
    if(node.tagName==='article'||node.tagName==='main'||attrs(node).role==='main')candidates.push(node)
    for(const child of node.childNodes||[])collect(child)
  }
  collect(tree)
  if(!markdown && candidates.length){
    // Pick the substantive semantic article, rather than including the entire page.
    const ranked=candidates.map(node=>({tag:node.tagName,...readTree(node)}))
      .filter(r=>r.blocks.some(b=>b.type!=='heading')).sort((a,b)=>b.text.length-a.text.length)
    const main=ranked[0],article=ranked.find(r=>r.tag==='article')
    if(article && article.text.length>=main.text.length*.55 && (article.outline.length||!main.outline.length))return result(article.blocks,article.outline)
    if(main)return result(main.blocks,main.outline)
  }
  return readTree(body||tree)
}
export function readTXT(source){
  const blocks=[]
  let pending=[]
  const flush=()=>{
    const text=pending.join(' ').trim()
    if(text)blocks.push({text,type:'paragraph',index:blocks.length,sourceType:'local'})
    pending=[]
  }
  const speaker=/^(?:~\s*)?(?:(?:MR|MRS|MS|DR|PROF)\.\s+)?[A-Z][A-Z'-]{1,24}(?: +[A-Z][A-Z'-]{1,24}){0,2}:\s/
  for(const line of source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').split('\n')){
    const text=line.trim()
    if(!text){flush();continue}
    if(speaker.test(text)){flush();pending.push(text);continue}
    if(pending.length && /[.!?]["')\]]?$/.test(pending.at(-1)) && /^[A-Z“"']/.test(text))flush()
    pending.push(text)
  }
  flush()
  return result(blocks)
}
export function readLocalText(source,format){
  let extracted
  if(format==='txt')extracted=readTXT(source)
  else if(format==='markdown')extracted=readHTML(marked.parse(source.replace(/^(?:\uFEFF)?---\r?\n(?=[A-Za-z_][\w .-]*:[ \t]*\S)[\s\S]*?\r?\n---(?:\r?\n|$)/,''),{async:false,gfm:true}),{markdown:true})
  else if(format==='html')extracted=readHTML(source)
  else throw Error('Unsupported local text format')
  if(!extracted.blocks.some(b=>b.type!=='heading'))throw Error('No readable document text')
  return extracted
}
