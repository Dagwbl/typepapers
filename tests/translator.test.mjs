import test from 'node:test'
import assert from 'node:assert/strict'
import {createTranslator} from '../src/translator.mjs'

const reply=(text,more={})=>({ok:true,json:async()=>({responseStatus:200,responseData:{translatedText:text},...more})})
test('the same sentence is sent once, also while the first answer is on its way',async()=>{
  let calls=0
  const t=createTranslator(async()=>{calls++;return reply('你好')})
  assert.deepEqual(await Promise.all([t.find('Hello','zh-CN'),t.find('Hello','zh-CN')]),['你好','你好'])
  await t.find('Hello','zh-CN')
  assert.equal(calls,1)
  assert.equal(t.peek('Hello','zh-CN'),'你好')
  assert.equal(t.peek('Hello','ja'),undefined)
})
test('a failed sentence can be tried again',async()=>{
  let calls=0
  const t=createTranslator(async()=>++calls===1?reply('QUOTA',{quotaFinished:true}):reply('好'))
  await assert.rejects(t.find('Good','zh-CN'),{message:'dailyLimit'})
  assert.equal(await t.find('Good','zh-CN'),'好')
})
test('text over the limit is never sent',async()=>{
  const t=createTranslator(()=>assert.fail('sent'))
  await assert.rejects(t.find('a'.repeat(501),'zh-CN'),{message:'tooLong'})
})
