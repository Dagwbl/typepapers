const assert=require('node:assert/strict'),fs=require('fs');
const source=fs.readFileSync(require.resolve('../addon/bootstrap.js'),'utf8');
const notes=[];
let writes=0,fail=false;
const Zotero={
 Search:class{addCondition(){} async search(){return notes.map((_,i)=>i)}},
 Items:{getAsync:async ids=>ids.map(i=>notes[i]),loadDataTypes:async()=>{}},
 Libraries:{get:()=>({editable:true})},
 Utilities:{htmlSpecialChars:s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')},
 Item:class{addTag(t){this.tag=t} addRelatedItem(p){this.related=p} setNote(s){this.html=s} getNote(){return this.html}
 async saveTx(){if(fail){fail=false;throw Error('failed')}writes++; if(!notes.includes(this))notes.push(this)}}
};
const win={document:{implementation:{createHTMLDocument:()=>({createElement:()=>({set innerHTML(s){this.content={querySelectorAll:()=>[{textContent:s.split('<pre>')[1].split('</pre>')[0]}]}}})})}}};
const factory=new Function('Zotero','localTextFormat','isEPUB',source.slice(source.indexOf('const PROGRESS_TAG'),source.indexOf('async function studyNotes'))+';return progressNote')(Zotero,()=>false,()=>false);
const pdf={key:'ITEM1234',libraryID:1,attachmentFilename:'A.pdf',parentItem:{id:123,isEditable:()=>true,getField:()=>'A & B'}};
const api=factory(win,pdf);
const input=(id,updated)=>({done:[id],updated,position:{id},sentences:4,sentenceIDs:['a','b','c','d'],typed:1});
require('node:test').test('merge typed and spoken progress across retries, tabs and duplicate notes',async()=>{
await Promise.all([api.save(input('b',20)),factory(win,pdf).save(input('a',10))]);
assert.equal(notes.length,1);assert.match(notes[0].html,/50% · A &amp; B/);assert.equal(notes[0].parentID,123);
assert.equal((await api.load()).position.id,'b');
assert.equal(await api.save(input('b',20)),false);
const duplicate=new Zotero.Item();duplicate.setNote('<pre>'+JSON.stringify({v:1,pdf:pdf.key,...input('c',5)})+'</pre>');notes.push(duplicate);
assert.equal((await api.load()).done.length,3);
await api.save(input('b',20));assert.match(notes[0].html,/75%/);assert.equal(notes.length,2);
const other=factory(win,{...pdf,key:'OTHER123',parentItem:null,getField:()=>''});
fail=true;await assert.rejects(other.save(input('a',1)));await other.save(input('a',1));assert.equal(notes.length,3);assert.equal(notes[2].related.key,'OTHER123');
assert.equal((await api.load()).done.length,3);assert.equal((await other.load()).done.length,1);
await other.save({...input('a',5),done:[],typed:0,spoken:['b','c']});
assert.equal((await other.load()).typed,1);
assert.equal((await other.load()).spokenCount,2);
assert.match(notes[2].html,/25% typed · 50% spoken/);
await other.save(input('d',6));
assert.equal((await other.load()).spokenCount,2);
assert.equal((await other.load()).typed,2);
assert.equal(notes.length,3);
})
