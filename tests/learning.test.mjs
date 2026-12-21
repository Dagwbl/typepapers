import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {getShortcutKey} from '../src/shortcuts.mjs'
import {stripWordPunctuation,resolveWordLookup} from '../src/dictionary.mjs'
test('TypeWords shortcut mapping distinguishes typing from commands',()=>{
  assert.equal(getShortcutKey({key:'d'}),'D')
  assert.equal(getShortcutKey({key:'d',altKey:true}),'Alt+D')
  assert.equal(getShortcutKey({key:'ArrowLeft',altKey:true}),'Alt+⬅')
  assert.equal(getShortcutKey({key:' ',code:'Space',ctrlKey:true}),'Ctrl+Space')
})
test('lookup resolves punctuation and caches the local shard',async t=>{
  let calls=0
  t.mock.method(globalThis,'fetch',async path=>{
    calls++
    assert.equal(path,'./dict/r.json')
    return {json:async()=>JSON.parse(await readFile('addon/content/dict/r.json','utf8'))}
  })
  assert.equal(stripWordPunctuation('“Research,”'),'Research')
  assert.match((await resolveWordLookup('Research.')).data[1],/研究/)
  assert.equal((await resolveWordLookup('researched')).data[3],'research')
  assert.equal((await resolveWordLookup('!!!')).data,null)
  assert.equal(calls,1)
})
