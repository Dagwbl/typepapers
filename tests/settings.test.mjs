import test from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULTS,SAMPLE,FILLS,TYPING_LEVELS,typingLevel,bracketMode,loadSettings,autoRead,typingSounds,resetSettings,sampleParts,readingLayout,READING_PRESETS,applyPreset,readingPreset,sidePanels} from '../src/settings.mjs'
import {SYMBOLS} from '../src/academic.mjs'

test('one automatic reading choice maps to the two stored switches',()=>{
  const o={...DEFAULTS}
  assert.equal(autoRead.get(o),'typing')
  for(const v of ['open','off','typing']){autoRead.set(o,v);assert.equal(autoRead.get(o),v)}
  autoRead.set(o,'open');autoRead.set(o,'off')
  o.articleSound=true  // the Auto button in the practice view
  assert.equal(autoRead.get(o),'open')
})
test('typing sounds cover every stored combination',()=>{
  for(const v of ['off','mistakes','keys','both']){const o={};typingSounds.set(o,v);assert.equal(typingSounds.get(o),v)}
})
test('reset restores defaults but keeps dictation and the side panels',()=>{
  const o={...DEFAULTS,size:30,theme:'dark',mask:true,outline:false,notes:false}
  resetSettings(o)
  assert.deepEqual(o,{...DEFAULTS,mask:true,outline:false,notes:false})
})
test('every fill option changes the sample sentence',()=>{
  const none={...DEFAULTS,hideCitations:false}
  typingLevel.set(none,'all')
  assert.deepEqual(sampleParts(none),[{text:SAMPLE,filled:false}])
  for(const key of [...FILLS.map(f=>f[0]),'brackets','bracketed'])assert.ok(sampleParts({...none,[key]:true}).some(p=>p.filled),key)
})
test('hidden citations disappear from the sample',()=>{
  assert.ok(!sampleParts(DEFAULTS).map(p=>p.text).join('').includes('[12]'))
})
test('reading layout turns stored choices into page classes and variables',()=>{
  const l=readingLayout({...DEFAULTS,align:'justify',sentenceFlow:true,lineSpacing:1.8,textWidth:900})
  assert.deepEqual(l.class,{serif:false,justify:true,flow:true,typewriter:true})
  assert.equal(l.style['--leading'],1.8)
  assert.equal(l.style['--measure'],'900px')
})
test('presets change the layout only, and the panel recognizes them',()=>{
  const o={...DEFAULTS,theme:'dark'}
  assert.equal(readingPreset(o),'comfortable')
  for(const {id} of READING_PRESETS){applyPreset(o,id);assert.equal(readingPreset(o),id)}
  assert.equal(o.theme,'dark')
  o.size++
  assert.equal(readingPreset(o),'')
})

test('both side panels stay reachable at every page width',()=>{
  const show=(...a)=>{const p=sidePanels(...a);return [p.outline&&'outline',p.notes&&'notes'].filter(Boolean).join()}
  const o={outline:true,notes:true,side:'auto'}
  assert.equal(show('wide',o,'',false,true),'outline,notes')
  assert.equal(show('wide',o,'',true,true),'outline')
  assert.equal(show('medium',o,'',false,true),'outline')
  assert.equal(show('medium',{...o,outline:false},'',false,true),'notes')
  assert.equal(show('medium',{...o,side:'notes'},'',false,true),'notes')
  assert.equal(show('medium',{...o,side:'none'},'',false,true),'')
  assert.equal(show('medium',o,'',false,false),'notes')
  assert.equal(show('slim',o,'',false,true),'')
  for(const name of ['outline','notes'])assert.equal(show('slim',o,name,false,true),name)
})

test('saved settings load safely, and the old Punctuation choice becomes every symbol group',()=>{
  const load=values=>{const o={...DEFAULTS};loadSettings(o,values);return o}
  assert.deepEqual(load({}),{...DEFAULTS})
  assert.deepEqual(load({size:'big',skipAlso:'x'}),{...DEFAULTS})
  assert.deepEqual(load({skipAlso:['%',3,null,'']}).skipAlso,['%'])
  assert.ok(SYMBOLS.every(key=>load({ignoreSymbol:true})[key]))
  assert.ok(SYMBOLS.every(key=>!load({ignoreSymbol:false})[key]))
})

test('typing levels set every fill, and the default is Skip data',()=>{
  const o={...DEFAULTS,skipAlso:['MPa']}
  assert.equal(typingLevel.get(o),'text')
  for(const {id} of TYPING_LEVELS){typingLevel.set(o,id);assert.equal(typingLevel.get(o),id)}
  assert.equal(sampleParts(o).filter(p=>!p.filled).map(p=>p.text).join('|'),'Tested to |methods| the |oven-dry| mortar |type A| lost |of its XRD peak in |at')
  assert.deepEqual(o.skipAlso,['MPa'])
  o.stops=false
  assert.equal(typingLevel.get(o),'')
})
test('brackets are one choice over two stored switches',()=>{
  const o={brackets:true,bracketed:true}
  assert.equal(bracketMode.get(o),'text')
  for(const v of ['type','marks','text']){bracketMode.set(o,v);assert.equal(bracketMode.get(o),v)}
})
