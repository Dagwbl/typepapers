/* Local, spine-ordered EPUB 2/3 text extraction. Nothing is executed or fetched. */
function epubPath(base, href) {
  const value = decodeURIComponent(href.split("#")[0].split("?")[0]);
  if (!value || /^(?:[a-z][a-z0-9+.-]*:|\/|\\)/i.test(value)) return null;
  const parts = base.split("/").slice(0,-1);
  for (const part of value.split("/")) {
    if (part === "..") { if (!parts.length) return null; parts.pop(); }
    else if (part && part !== ".") parts.push(part);
  }
  return parts.join("/");
}
function readEPUB(read, parse) {
  const xml = path => {
    const doc=parse(read(path),"application/xml");
    if (doc.getElementsByTagNameNS("*","parsererror").length) throw Error("Invalid EPUB XML: "+path);
    return doc;
  };
  const all=(node,name)=>Array.from(node.getElementsByTagNameNS("*",name));
  const container=xml("META-INF/container.xml");
  const root=all(container,"rootfile")[0]?.getAttribute("full-path");
  const opf=root && epubPath("",root);
  if (!opf) throw Error("EPUB package not found");
  const pkg=xml(opf);
  const items=new Map(all(pkg,"item").map(item=>[item.getAttribute("id"),item]));
  const blocks=[],outline=[];
  const skipped=new Set(["script","style","nav","noscript","svg","math","template","head"]);
  const paragraphTags=new Set(["p","li","blockquote","pre","dt","dd"]);
  let size=0;
  const emit=(text,type,level)=>{
    text=text.replace(/\s+/g," ").trim();
    if(!text)return;
    size+=text.length;
    if(size>20*1024*1024)throw Error("EPUB text is too large");
    const index=blocks.length;
    blocks.push({text,type,index,sourceType:"epub"});
    if(type==="heading")outline.push({title:text,level,index});
  };
  function collect(element) {
    const tag=element.localName?.toLowerCase();
    if(skipped.has(tag) || element.hasAttribute?.("hidden") || element.getAttribute?.("aria-hidden")==="true")return "";
    if(tag==="br")return "\n";
    return Array.from(element.childNodes||[]).map(n=>n.nodeType===3?n.nodeValue:n.nodeType===1?collect(n):"").join("");
  }
  function walk(element) {
    const tag=element.localName?.toLowerCase();
    if(skipped.has(tag) || element.hasAttribute?.("hidden") || element.getAttribute?.("aria-hidden")==="true")return;
    if(/^h[1-6]$/.test(tag)){emit(collect(element),"heading",Number(tag[1]));return;}
    const nestedBlocks=Array.from(element.children||[]).some(n=>paragraphTags.has(n.localName)||/^h[1-6]$|^div$|^section$|^ol$|^ul$/.test(n.localName));
    if(!nestedBlocks && (paragraphTags.has(tag) || tag==="div")){
      for(const line of collect(element).split("\n"))emit(line,tag==="li"?"listitem":"paragraph");
      return;
    }
    let pending="";
    const flush=()=>{for(const line of pending.split("\n"))emit(line,"paragraph");pending="";};
    for(const node of element.childNodes||[]){
      if(node.nodeType===3)pending+=node.nodeValue;
      else if(node.nodeType===1){
        if(/^(?:span|em|strong|a|b|i|small|sup|sub|br)$/i.test(node.localName))pending+=collect(node);
        else {flush();walk(node);}
      }
    }
    flush();
  }
  for(const ref of all(pkg,"itemref")){
    if(ref.getAttribute("linear")==="no")continue;
    const item=items.get(ref.getAttribute("idref"));
    if(!item || /(?:^|\s)nav(?:\s|$)/.test(item.getAttribute("properties")||""))continue;
    if(!/^(?:application\/xhtml\+xml|text\/html)$/.test(item.getAttribute("media-type")||""))continue;
    const path=epubPath(opf,item.getAttribute("href")||"");if(!path)continue;
    const source=read(path);
    // Parse as XML only: HTML parsing in a privileged DOM may load resource URLs.
    // EPUB content must be well-formed XHTML; fail explicitly rather than drop a chapter.
    const doc=parse(source,"application/xhtml+xml");
    if(all(doc,"parsererror").length)throw Error("Invalid EPUB chapter: "+path);
    const body=all(doc,"body")[0];
    if(!body)throw Error("EPUB chapter has no body: "+path);
    walk(body);
  }
  if(!blocks.some(block=>block.type!=="heading"))throw Error("No readable EPUB text");
  return {text:blocks.map(b=>b.text).join("\n"),blocks,outline};
}
if(typeof module!=="undefined")module.exports={epubPath,readEPUB};
