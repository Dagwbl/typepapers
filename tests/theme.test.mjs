import test from 'node:test'
import assert from 'node:assert/strict'
import {reactive} from 'vue'
import {resolveTheme,useTheme} from '../src/theme.mjs'

test('resolves explicit and system themes', ()=>{
  assert.equal(resolveTheme('system',true),'dark')
  assert.equal(resolveTheme('system',false),'light')
  assert.equal(resolveTheme('light',true),'light')
  assert.equal(resolveTheme('dark',false),'dark')
})

test('toggle flips the theme and returns to system when it matches the OS', ()=>{
  const options=reactive({theme:'system'})
  const {dark,toggleTheme}=useTheme(options) // no matchMedia in node: system is light
  assert.equal(dark.value,false)
  toggleTheme()
  assert.equal(options.theme,'dark')
  assert.equal(dark.value,true)
  toggleTheme()
  assert.equal(options.theme,'system')
  assert.equal(dark.value,false)
})
