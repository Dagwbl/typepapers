import test from 'node:test'
import assert from 'node:assert/strict'
import {speakPrompt} from '../src/speak-prompt.mjs'

test('the empty field says what to do next',()=>{
  const act='say the word',ask=(system,state,error='')=>speakPrompt({system,own:system!=='mac',ear:{state,error},dictation:{state:'off'},act})
  assert.equal(ask('win','on'),'Say the word')
  assert.equal(ask('win','off'),'Click the microphone, then say the word')
  assert.equal(ask('mac','off'),'Press the microphone key, then say the word')
  assert.equal(speakPrompt({system:'mac',own:false,ear:{},dictation:{state:'on'},act}),'Say the word')
  assert.equal(ask('win','failed','No microphone was found.'),'No microphone was found. Click the microphone to try again, or press Win + H for the dictation of your system.')
  assert.equal(ask('','failed','No microphone was found.'),'No microphone was found. Click the microphone to try again.')
})

test('the Mac asks once whether Type Papers may use the microphone', () => {
  const ask=asking=>speakPrompt({system:'mac',own:true,ear:{state:'starting',asking,error:''},dictation:{state:'off'},act:'say the word'})
  assert.equal(ask(false),'Starting the microphone…')
  assert.equal(ask(true),'Your Mac is asking about the microphone. Click Allow, then say the word')
})

test('dictation that ended by itself starts again with the microphone button', () => {
  const ask=state=>speakPrompt({system:'mac',own:false,ear:{},dictation:{state},act:'say the word'})
  assert.equal(ask('starting'),'Starting dictation…')
  assert.equal(ask('ended'),'Click the microphone, then say the word')
})
