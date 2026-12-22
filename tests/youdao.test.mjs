import test from 'node:test'
import assert from 'node:assert/strict'
import {wordUrl,playWord} from '../src/youdao.mjs'

test('only a word or short phrase is sent to Youdao, and only when it is chosen',()=>{
  assert.equal(wordUrl('porosity','youdao:us'),'https://dict.youdao.com/dictvoice?audio=porosity&type=2')
  assert.equal(wordUrl(' Porosity ','youdao:uk'),'https://dict.youdao.com/dictvoice?audio=Porosity&type=1')
  assert.ok(wordUrl('well-known','youdao:us'))
  assert.ok(wordUrl('author’s','youdao:us'))
  assert.equal(wordUrl('at  the expense\nof','youdao:us'),'https://dict.youdao.com/dictvoice?audio=at%20the%20expense%20of&type=2')
  for(const text of ['one two three four five six','The mortar was cured.','LC3','18.5%','a@b.com','','孔隙'])assert.equal(wordUrl(text,'youdao:us'),null,text)
  for(const voice of ['','kokoro:af_heart',undefined])assert.equal(wordUrl('porosity',voice),null)
})

function setup(play=()=>Promise.resolve(),wait=1000){
  const calls=[],audio={play,pause(){calls.push('pause')}}
  const stop=playWord('u',{volume:.5,speed:1.2,wait,create:()=>audio,ended:()=>calls.push('ended'),failed:()=>calls.push('failed')})
  return {calls,audio,stop}
}
test('a word plays at the chosen speed and volume and reports its end once',()=>{
  const {calls,audio}=setup(),end=audio.onended
  assert.deepEqual([audio.src,audio.volume,audio.playbackRate],['u',.5,1.2])
  end();end()
  assert.deepEqual(calls,['pause','ended'])
})
test('an error and a refused play report one failure',async()=>{
  const {calls,audio}=setup(()=>Promise.reject(new Error('refused')))
  audio.onerror()
  await new Promise(r=>setTimeout(r))
  assert.deepEqual(calls,['pause','failed'])
})
test('a slow connection fails over, but a word that is playing is left alone',async()=>{
  const slow=setup(undefined,5),playing=setup(undefined,5)
  playing.audio.onplaying()
  await new Promise(r=>setTimeout(r,20))
  assert.deepEqual(slow.calls,['pause','failed'])
  assert.deepEqual(playing.calls,[])
  playing.stop()
})
test('stopping reports nothing',async()=>{
  const {calls,stop}=setup(undefined,5)
  stop()
  await new Promise(r=>setTimeout(r,20))
  assert.deepEqual(calls,['pause'])
})
