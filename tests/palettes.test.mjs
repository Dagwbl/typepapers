import test from 'node:test'
import assert from 'node:assert/strict'
import {PALETTES,MAIN_COLORS,paletteOf,paletteVariables,withMainColor,contrast,fromHue,hueOf} from '../src/palettes.mjs'
import {DEFAULTS} from '../src/settings.mjs'

for(const palette of PALETTES)for(const mode of ['light','dark'])test(`${palette.name} ${mode} is readable`,()=>{
  const c=palette[mode]
  const check=(front,back,least)=>{
    const got=contrast(c[front]||front,c[back])
    assert.ok(got>=least,`${front} on ${back}: ${got.toFixed(2)}, needs ${least}`)
  }
  for(const back of ['bg','paper']){
    check('ink',back,10)
    for(const front of ['soft','accent','red'])check(front,back,4.5)
    check('muted',back,3)
  }
  // The same text on the page, the strip under the current sentence, the bars and the side panels.
  for(const back of ['page','now'])for(const front of ['accent','red'])check(front,back,4.5)
  // The letters to type next stay easy to read. Text ahead is light on purpose.
  check('ink','now',10)
  check('next','now',4.5)
  check('ahead','page',2.75)
  for(const back of ['bar','side'])for(const front of ['soft','accent','red'])check(front,back,4.5)
  for(const back of ['side','well'])check('muted',back,3)
  check('soft','well',4.5)
  // Each step away from the caret is quieter.
  const strength=['ink','next','ahead'].map(k=>contrast(c[k],c.paper))
  assert.deepEqual(strength,[...strength].sort((a,b)=>b-a))
  check('accent','tint',4.5)
  check('red','bad',4.5)
  check('#ffffff','fill',4.5)
})
test('there are six themes, Zotero first, and an unknown name falls back to the default',()=>{
  assert.equal(PALETTES.length,6)
  assert.equal(PALETTES[0].id,'zotero')
  assert.equal(paletteOf('gone').id,DEFAULTS.palette)
  assert.match(paletteVariables('sage')['--accent'],/^light-dark\(#\w{6},#\w{6}\)$/)
})
test('any main color stays readable on every theme',()=>{
  for(const {light,dark} of PALETTES)for(const [colors,isDark] of [[light,false],[dark,true]])
    for(const color of [...MAIN_COLORS.map(([,c])=>c),'#ffff00','#000000','#ffffff']){
      const c=withMainColor(colors,color,isDark)
      for(const back of ['page','now','bar','side','tint','paper'])assert.ok(contrast(c.accent,c[back])>=4.5,`${color} on ${back}`)
      assert.ok(contrast('#ffffff',c.fill)>=4.5)
    }
  assert.equal(withMainColor(PALETTES[0].light,'',false),PALETTES[0].light)
  assert.equal(withMainColor(PALETTES[0].light,'red;',false),PALETTES[0].light)
})
test('the hue slider and color codes agree',()=>{
  for(const hue of [0,45,120,200,300,359])assert.ok(Math.abs(hueOf(fromHue(hue))-hue)<=1)
  assert.equal(hueOf('#808080'),0)
})
