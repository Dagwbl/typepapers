import test from 'node:test'
import assert from 'node:assert/strict'
import {PALETTES,paletteOf,paletteVariables} from '../src/palettes.mjs'
import {DEFAULTS} from '../src/settings.mjs'

const luminance=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  .map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4).reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0)
const contrast=(a,b)=>{const [x,y]=[luminance(a),luminance(b)].sort((m,n)=>n-m);return (x+.05)/(y+.05)}

for(const palette of PALETTES)for(const mode of ['light','dark'])test(`${palette.name} ${mode} is readable`,()=>{
  const c=palette[mode]
  const check=(front,back,least)=>{
    const got=contrast(c[front]||front,c[back])
    assert.ok(got>=least,`${front} on ${back}: ${got.toFixed(2)}, needs ${least}`)
  }
  for(const back of ['bg','paper']){
    check('ink',back,10)
    for(const front of ['soft','accent','typed','typed-past','red'])check(front,back,4.5)
    // Text ahead is soft on purpose, but still easy to read on.
    check('next',back,7)
    check('ahead',back,3.6)
    check('muted',back,3)
  }
  // Each step away from the caret is quieter.
  const strength=['ink','next','typed-past','ahead'].map(k=>contrast(c[k],c.paper))
  assert.deepEqual(strength,[...strength].sort((a,b)=>b-a))
  check('accent','tint',4.5)
  check('red','bad',4.5)
  check('#ffffff','fill',4.5)
})
test('there are five themes, and an unknown name falls back to the default',()=>{
  assert.equal(PALETTES.length,5)
  assert.equal(paletteOf('gone').id,DEFAULTS.palette)
  assert.match(paletteVariables('sage')['--accent'],/^light-dark\(#\w{6},#\w{6}\)$/)
})
