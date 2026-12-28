import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import {readTXT,readLocalText} from '../src/local-text.mjs'
import text from '../addon/content/text.js'

test('TXT preserves short dialogue and joins wrapped prose',()=>{
 const result=readTXT('A normal paragraph with a line\nwrap here.\n\nMAN: Hello.\nWOMAN: Yes?\nMAN: Thanks.\nMAN: Thanks.')
 assert.deepEqual(result.blocks.map(b=>b.text),['A normal paragraph with a line wrap here.','MAN: Hello.','WOMAN: Yes?','MAN: Thanks.','MAN: Thanks.'])
 const sections=text.parsePaper(result.text,result.blocks,true,result.outline)
 assert.equal(sections.flatMap(s=>s.rows).length,5)
})
test('Markdown retains headings and meaningful sentences, removes presentation markup and code blocks',()=>{
 const result=readLocalText('---\ntitle: Sample\n---\n# Chapter 1\n\n**Bold** and [linked text](https://invalid.test) in a paragraph.\n\n## Lesson 1\n\n- A list sentence.\n- A second sentence.\n\n> Quoted prose.\n\n~~~js\nalert("not practice")\n~~~\n\n![image](https://invalid.test/pic.png)','markdown')
 assert.deepEqual(result.outline.map(o=>[o.title,o.level]),[['Chapter 1',1],['Lesson 1',2]])
 assert.deepEqual(result.blocks.filter(b=>b.type!=='heading').map(b=>b.text),['Bold and linked text in a paragraph.','A list sentence.','A second sentence.','Quoted prose.'])
 const sections=text.parsePaper(result.text,result.blocks,true,result.outline)
 assert.deepEqual(sections.map(s=>s.name),['Chapter 1','Lesson 1'])
 assert.equal(sections.outline.length,2)
})
test('HTML snapshot selection is inert and ignores chrome or executable/external resources',()=>{
 const origFetch=globalThis.fetch
 let fetches=0
 globalThis.fetch=()=>{fetches++;throw Error('Unexpected fetch')}
 try{
  const result=readLocalText('<html><head><base href="https://invalid.test/"><link rel="stylesheet" href="remote.css"></head><body><header>Site masthead</header><nav>Menu</nav><main><article><h1>Actual article</h1><p>Read <b>this</b> sentence &amp; keep it. <a href="https://invalid.test/">Visible link</a>.</p><p>Two lines<br>Second line.</p><img src="https://invalid.test/pic" onerror="alert(1)"><iframe src="https://invalid.test/"></iframe><script>fetch("https://invalid.test")</script><div class="cookie-banner">Consent message</div><p hidden>Hidden</p><aside>Related article</aside><form><input>Form copy</form><footer>Footer</footer></article></main></body></html>','html')
  assert.deepEqual(result.blocks.map(b=>b.text),['Actual article','Read this sentence & keep it. Visible link.','Two lines','Second line.'])
  assert.equal(fetches,0)
  assert.deepEqual(result.outline.map(o=>o.title),['Actual article'])
 }finally{globalThis.fetch=origFetch}
})
test('HTML body fallback ignores noisy content and preserves headings',()=>{
 const result=readLocalText('<body><div class="advertisement">Ignore this</div><h2>Section</h2><p>This paragraph\nwraps across source lines.</p><div><p>Nested paragraph.</p></div><div style="display:none">Hidden</div></body>','html')
 assert.deepEqual(result.blocks.map(b=>b.text),['Section','This paragraph wraps across source lines.','Nested paragraph.'])
})
test('Zotero routes local attachment targets with no URL fetching or PDF worker',async()=>{
 let opened=[],reads=[]
 const txt={id:10,isAttachment:()=>true,isFileAttachment:()=>true,attachmentContentType:'text/plain',attachmentFilename:'dialogue.txt',getFilePathAsync:async()=>'/local/dialogue.txt'}
 const md={...txt,id:11,attachmentFilename:'chapter.md'}
 const html={...txt,id:12,attachmentContentType:'text/html',attachmentFilename:'index.html'}
 const remote={...html,id:13,isFileAttachment:()=>false,attachmentLinkMode:3,getFilePathAsync:async()=>{throw Error('Remote path access!')}}
 const pdf={id:14,isPDFAttachment:()=>true}
 const epub={id:15,isEPUBAttachment:()=>true}
 const parent={isRegularItem:()=>true,getBestAttachment:async()=>remote,getAttachments:()=>[13,11,14]}
 const items=new Map([txt,md,html,remote,pdf,epub].map(i=>[i.id,i]))
 const ctx=vm.createContext({Zotero:{Items:{get:id=>items.get(id)},Reader:{open:(id,loc)=>opened.push([id,loc])},PDFWorker:{getFullText:()=>{throw Error('Wrong reader')}}},IOUtils:{exists:async()=>true,stat:async()=>({size:32}),readUTF8:async path=>{reads.push(path);return 'MAN: Hello.'}},readLocalText})
 vm.runInContext(readFileSync(new URL('../addon/bootstrap.js',import.meta.url),'utf8'),ctx)
 vm.runInContext('localTextScript.TypePapersLocalText={readLocalText}',ctx)
 assert.equal(ctx.localTextFormat(txt),'txt')
 assert.equal(ctx.localTextFormat(md),'markdown')
 assert.equal(ctx.localTextFormat(html),'html')
 assert.equal(ctx.localTextFormat(remote),null)
 assert.equal(await ctx.pdfFor(parent),md)
 assert.equal(await ctx.pdfFor(pdf),pdf)
 assert.equal(await ctx.pdfFor(epub),epub)
 assert.equal((await ctx.readPaper(txt)).blocks[0].text,'MAN: Hello.')
 assert.deepEqual(reads,['/local/dialogue.txt'])
 const win={ZoteroPane:{viewAttachment:(...args)=>opened.push(args)}}
 await ctx.openSource(win,txt,1)
 await ctx.openSource(win,remote,1)
 await ctx.openSource(win,pdf,2)
 assert.deepEqual(opened[0],[10,null,true])
 assert.equal(opened[1][0],14)
 assert.equal(opened[1][1].pageIndex,2)
 assert.equal(opened.length,2)
})

test('saved article header keeps the chapter title and legitimate cookie content, not site chrome',()=>{
 const result=readLocalText('<body><header><h1>Site name</h1></header><main><p>Extra unrelated introduction.</p><article id="cookie-recipe"><header><h1>Cookie recipe</h1><p>By author</p><nav>Share article</nav></header><p>Read the ingredients carefully before beginning. The instructions are clear and concise.</p><p>Now make the dough and bake.</p></article><p>Extra unrelated footer.</p></main><div class="cookie-banner">Cookie consent</div></body>','html')
 assert.equal(result.outline[0].title,'Cookie recipe')
 assert.deepEqual(result.blocks.map(x=>x.text),['Cookie recipe','Read the ingredients carefully before beginning. The instructions are clear and concise.','Now make the dough and bake.'])
})

test('Markdown horizontal rules do not remove a passage that is not YAML front matter',()=>{
 const result=readLocalText('---\nStart reading this passage.\n\n---\n\n# Lesson\n\nContinue reading.','markdown')
 assert.ok(result.text.includes('Start reading this passage.'))
 assert.ok(result.text.includes('Continue reading.'))
})
