import test from 'node:test'
import assert from 'node:assert/strict'
import {DEFAULTS,SAMPLE,FILLS,TYPING_LEVELS,typingLevel,READY_RULES,addRules,switchRule,removeRule,loadSettings,autoRead,typingSounds,resetSettings,sampleParts,readingLayout,READING_PRESETS,applyPreset,readingPreset,sidePanels,engines,listenHint} from '../src/settings.mjs'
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
  for(const key of FILLS.map(f=>f[0]))assert.ok(sampleParts({...none,[key]:true}).some(p=>p.filled),key)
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
  assert.deepEqual(load({size:'big',rules:'x'}),{...DEFAULTS})
  assert.deepEqual(load({rules:[{text:'%',on:true},3,null,{text:''}]}).rules,[...READY_RULES,{text:'%',on:true}])
  assert.ok(SYMBOLS.every(key=>load({ignoreSymbol:true})[key]))
  assert.ok(SYMBOLS.every(key=>!load({ignoreSymbol:false})[key]))
})

test('offline recognition choices persist without changing older speech settings',()=>{
  for(const listenWith of ['own','tinyasr','system']){
    const o={...DEFAULTS}
    loadSettings(o,JSON.parse(JSON.stringify({listenWith})))
    assert.equal(o.listenWith,listenWith)
  }
  const o={...DEFAULTS}
  loadSettings(o,{listenWith:'unknown'})
  assert.equal(o.listenWith,DEFAULTS.listenWith)
  assert.deepEqual(engines('').map(([id])=>id),['own','tinyasr'])
  assert.deepEqual(engines('mac').map(([id])=>id),['own','tinyasr','system'])
  assert.match(listenHint('tinyasr','mac'),/experimental.*works offline/i)
})

test('typing levels set every fill, and the default is Skip data',()=>{
  const o={...DEFAULTS,rules:[{text:'MPa',on:true}]}
  assert.equal(typingLevel.get(o),'text')
  for(const {id} of TYPING_LEVELS){typingLevel.set(o,id);assert.equal(typingLevel.get(o),id)}
  assert.equal(sampleParts(o).filter(p=>!p.filled).map(p=>p.text).join('|'),'Tested to |methods| the |oven-dry| mortar |type A| lost |of its XRD peak in |at')
  assert.equal(o.rules.length,1)
  o.stops=false
  assert.equal(typingLevel.get(o),'')
})
test('rules can be added, switched and removed, and ready ones stay',()=>{
  const o={...DEFAULTS},[ready]=READY_RULES,list=()=>o.rules.map(r=>r.text+(r.on?' on':' off'))
  addRules(o,'MPa, et al.');switchRule(o,'MPa',false);switchRule(o,ready.text,true)
  assert.deepEqual(list(),[ready.text+' on','MPa off','et al. on'])
  addRules(o,'MPa')  // adding a rule that is off turns it on
  removeRule(o,'et al.');removeRule(o,ready.text)
  assert.deepEqual(list(),[ready.text+' on','MPa on'])
  assert.equal(DEFAULTS.rules[0].on,false)
  const saved={...DEFAULTS}
  loadSettings(saved,JSON.parse(JSON.stringify(o)))
  assert.deepEqual(saved.rules,o.rules)
})

test('a closed invitation to the natural voice stays closed after a reset',()=>{
  const o={...DEFAULTS,voiceInvite:false,size:30}
  resetSettings(o)
  assert.equal(o.voiceInvite,false)
  assert.equal(o.size,DEFAULTS.size)
})
