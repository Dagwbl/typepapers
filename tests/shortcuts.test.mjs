import test from 'node:test'
import assert from 'node:assert/strict'
import {getShortcutKey,defaultBindings,commands,formatKey,shortcutError,cleanShortcuts} from '../src/shortcuts.mjs'
import {DEFAULTS,loadSettings,resetSettings} from '../src/settings.mjs'

test('defaults are unique and valid on both platforms',()=>{
  for(const mac of [true,false]){
    const bindings=defaultBindings(mac)
    assert.equal(new Set(Object.values(bindings)).size,commands.length)
    for(const [id,key] of Object.entries(bindings))assert.equal(shortcutError(id,key,bindings,mac),'',id)
  }
  const apple=defaultBindings(true),other=defaultBindings(false)
  assert.equal(apple.help,'Ctrl+K')
  assert.equal(apple.replay,'Meta+Enter')
  assert.equal(apple.speak,'Alt+Enter')
  assert.equal(apple.previous,'Meta+⬅')
  assert.equal(other.replay,'Ctrl+Space')
  assert.equal(other.previous,'Alt+⬅')
  assert.equal(other.help,'Alt+K')
})
test('Mac modifier symbols and modified characters agree with the keyboard recorder',()=>{
  assert.equal(formatKey(getShortcutKey({key:'Enter',metaKey:true}),true),'⌘↩')
  assert.equal(formatKey(getShortcutKey({key:'ArrowRight',metaKey:true}),true),'⌘→')
  assert.equal(formatKey(getShortcutKey({key:'f',ctrlKey:true,shiftKey:true}),true),'⌃⇧F')
  assert.equal(formatKey('Alt+⬅',false),'Alt + ←')
  assert.equal(getShortcutKey({key:'!',code:'Digit1',ctrlKey:true,shiftKey:true}),'Ctrl+Shift+1')
  assert.equal(getShortcutKey({key:'中',code:'KeyK',ctrlKey:true}),'Ctrl+K')
  assert.notEqual(getShortcutKey({key:'˚',altKey:true,code:'KeyK'}),defaultBindings(true).help)
  assert.equal(getShortcutKey({key:'Enter',altKey:true,getModifierState:name=>name==='AltGraph'}),'Alt+Enter')
})
test('composition, dead keys and AltGr text never run shortcuts',()=>{
  for(const props of [{key:'Dead'},{keyCode:229},{isComposing:true},{key:'Process'},{altKey:true,getModifierState:()=>true}])
    assert.equal(getShortcutKey({key:'e',code:'KeyE',ctrlKey:true,...props}),'')
})
test('editor identifies conflicting commands and reserves typing and system shortcuts',()=>{
  const bindings=defaultBindings(true)
  for(const key of ['Ctrl+Space','Meta+Space','Meta+Q','Meta+W','Alt+K','Alt+Shift+E','Escape','Tab','A','Shift+A','Enter','Space'])
    assert.ok(shortcutError('focus',key,bindings,true),key)
  assert.match(shortcutError('focus','Ctrl+K',bindings,true),/Keyboard shortcuts/)
  assert.equal(shortcutError('focus','Ctrl+Shift+K',bindings,true),'')
  assert.equal(shortcutError('focus','',bindings,true),'')
})
test('platform-specific remaps and disabled commands survive settings reload and reset',()=>{
  const shortcuts={mac:{help:'',focus:'Ctrl+K',next:'Ctrl+Shift+N'},other:{help:'Alt+Shift+K'}}
  const settings={...DEFAULTS}
  loadSettings(settings,JSON.parse(JSON.stringify({shortcuts})))
  assert.deepEqual(settings.shortcuts,shortcuts)
  resetSettings(settings)
  assert.deepEqual(settings.shortcuts,{})
  assert.deepEqual(cleanShortcuts(null),{})
  assert.deepEqual(cleanShortcuts({mac:{focus:'Ctrl+K',help:'Ctrl+L',skip:42,unknown:'Ctrl+J'}}),{mac:{}})
})

test('word shortcuts can be changed independently and reserve Tab for navigation',()=>{
  for(const mac of [true,false]){
    const defaults=defaultBindings(mac)
    assert.equal(defaults.skip,getShortcutKey({key:'Tab'}))
    assert.equal(defaults.previousWord,getShortcutKey({key:'Tab',shiftKey:true}))
    assert.ok(shortcutError('focus','Shift+Tab',{},mac))
  }
  const saved={mac:{skip:'Ctrl+Shift+J',previousWord:'Ctrl+Shift+K'},other:{skip:'',previousWord:''}}
  assert.deepEqual(cleanShortcuts(saved),saved)
})
