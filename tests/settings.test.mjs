import test from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULTS,SAMPLE,FILLS,SYMBOL_FILLS,loadSettings,autoRead,typingSounds,resetSettings,sampleParts,readingLayout,READING_PRESETS,applyPreset,readingPreset,sidePanels} from '../src/settings.mjs'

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
  for(const [key] of [...FILLS,...SYMBOL_FILLS])none[key]=false
  assert.deepEqual(sampleParts(none),[{text:SAMPLE,filled:false}])
  for(const [key] of [...FILLS,...SYMBOL_FILLS])assert.ok(sampleParts({...none,[key]:true}).some(p=>p.filled),key)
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
  assert.ok(SYMBOL_FILLS.every(([key])=>load({ignoreSymbol:true})[key]))
  assert.ok(SYMBOL_FILLS.every(([key])=>!load({ignoreSymbol:false})[key]))
})
