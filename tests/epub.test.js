const test=require("node:test"),assert=require("node:assert/strict");
const {DOMParser}=require("@xmldom/xmldom");
const {readEPUB,epubPath}=require("../addon/content/epub.js");
const {parsePaper,splitPaper}=require("../addon/content/text.js");
const parse=(text,type)=>new DOMParser().parseFromString(text,type);
test("EPUB package: spine order, navigation exclusion, chapter headings, dialogue paragraphs",()=>{
 const docs={
  "META-INF/container.xml":'<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf"/></rootfiles></container>',
  "OEBPS/book.opf":'<package xmlns="http://www.idpf.org/2007/opf"><manifest><item id="two" href="text/two.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" properties="nav" media-type="application/xhtml+xml"/><item id="one" href="text/one%20chapter.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="nav"/><itemref idref="one"/><itemref idref="two"/></spine></package>',
  "OEBPS/text/one chapter.xhtml":'<html xmlns="http://www.w3.org/1999/xhtml"><body><h1>Book one</h1><h2>Lesson 1</h2><p>MAN: Hello there.</p><p>WOMAN: <b>Yes?</b></p><script>Ignored</script><p>MR. SMITH: Good morning.</p></body></html>',
  "OEBPS/text/two.xhtml":'<html xmlns="http://www.w3.org/1999/xhtml"><body><h2>Lesson 2</h2><p>Ask the doctor.</p><p>Thank you.</p></body></html>'
 };
 const read=name=>{assert.ok(name in docs,name);return docs[name]};
 const result=readEPUB(read,parse);
 assert.deepEqual(result.outline.map(h=>[h.title,h.level]),[["Book one",1],["Lesson 1",2],["Lesson 2",2]]);
 assert.match(result.text,/MAN: Hello there\./);
 assert.doesNotMatch(result.text,/Ignored/);
 const sections=parsePaper(result.text,result.blocks,true,result.outline);
 assert.deepEqual(sections.flatMap(s=>s.rows.map(r=>r.text)),["MAN: Hello there.","WOMAN: Yes?","MR. SMITH: Good morning.","Ask the doctor.","Thank you."]);
});
test("EPUB paths resolve inside archive only",()=>{
 assert.equal(epubPath("OEBPS/book.opf","text/one%20chapter.xhtml#start"),"OEBPS/text/one chapter.xhtml");
 assert.equal(epubPath("OEBPS/package.opf","https://example.test/a"),null);
 assert.equal(epubPath("OEBPS/package.opf","../../outside"),null);
});
test("dialogue honorifics are not treated as independent sentences",()=>{
 assert.deepEqual(splitPaper("MRS. WILLIAMS: Good morning."),["MRS. WILLIAMS: Good morning."]);
});

test("Zotero attachment selection accepts EPUB and keeps the supported best attachment",async()=>{
 const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
 const epub={id:1,isPDFAttachment:()=>false,isEPUBAttachment:()=>true};
 const pdf={id:2,isPDFAttachment:()=>true};
 const unsupported={id:3,isPDFAttachment:()=>false,deleted:false};
 const parent={isPDFAttachment:()=>false,isRegularItem:()=>true,getBestAttachment:async()=>unsupported,getAttachments:()=>[3,1,2]};
 const items=new Map([[1,epub],[2,pdf],[3,unsupported]]);
 const context=vm.createContext({Zotero:{Items:{get:id=>items.get(id)}}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,"../addon/bootstrap.js"),"utf8"),context);
 assert.equal(await context.pdfFor(epub),epub);
 assert.equal(await context.pdfFor(pdf),pdf);
 assert.equal(await context.pdfFor(parent),epub);
 parent.getBestAttachment=async()=>pdf;
 assert.equal(await context.pdfFor(parent),pdf);
 epub.deleted=true;
 assert.equal(await context.pdfFor(epub),null);
});

test("EPUB preserves book prose even when it resembles PDF metadata or headings",()=>{
 const blocks=[
  {text:"Summary",type:"heading",index:0,sourceType:"epub"},
  {text:"CONTACT the author.",type:"paragraph",index:1,sourceType:"epub"},
  {text:"E-mail: reader@example.com.",type:"paragraph",index:2,sourceType:"epub"},
  {text:"References",type:"heading",index:3,sourceType:"epub"},
  ...[4,5,6].map(index=>({text:"Yes?",type:"paragraph",index,sourceType:"epub"})),
  {text:"Results",type:"paragraph",index:7,sourceType:"epub"},
 ];
 const sections=parsePaper("",blocks,true,[{title:"Summary",level:1,index:0},{title:"References",level:2,index:3}]);
 assert.deepEqual(sections.map(s=>s.name),["Summary","References"]);
 assert.deepEqual(sections.flatMap(s=>s.rows.map(r=>r.text)),["CONTACT the author.","E-mail: reader@example.com.","Yes?","Yes?","Yes?","Results"]);
});

test("EPUB nested blockquotes and line breaks preserve separate dialogue turns",()=>{
 const docs={
 "META-INF/container.xml":'<container><rootfile full-path="book.opf"/></container>',
 "book.opf":'<package><manifest><item id="a" href="a.xhtml" media-type="application/xhtml+xml"/></manifest><spine><itemref idref="a"/></spine></package>',
 "a.xhtml":'<html xmlns="http://www.w3.org/1999/xhtml"><body><blockquote><p>MAN: Hello.</p><p>WOMAN: Yes?</p></blockquote><div>MAN: Wait.<br/>WOMAN: Why?</div></body></html>'
 };
 const result=readEPUB(name=>docs[name],parse);
 assert.deepEqual(result.blocks.map(b=>b.text),["MAN: Hello.","WOMAN: Yes?","MAN: Wait.","WOMAN: Why?"]);
});

test("source navigation chooses page offsets according to the destination attachment, not the current one",()=>{
 const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
 const epub={id:1,libraryID:1,key:"EPUB",isEPUBAttachment:()=>true},pdf={id:2,libraryID:1,key:"PDF",isPDFAttachment:()=>true};
 const items=new Map([["EPUB",epub],["PDF",pdf]]),calls=[];
 const context=vm.createContext({Zotero:{Items:{getByLibraryAndKey:(_,key)=>items.get(key)},Reader:{open:(id,options)=>calls.push([id,options])}}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,"../addon/bootstrap.js"),"utf8"),context);
 context.libraryBridge({},epub,null).source("PDF",7);
 context.libraryBridge({},pdf,null).source("EPUB",7);
 assert.equal(JSON.stringify(calls),JSON.stringify([[2,{pageIndex:7}],[1,null]]));
});
